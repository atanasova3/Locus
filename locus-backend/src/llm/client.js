const { isPaid, TRIP_MODEL_POOL, hasConfiguredModel } = require("./models");
const { reserve, recordSpend } = require("./spend");
const { httpError } = require("../utils/httpError");

const PAID_IDLE_MS = 20000;
const IDLE_TIMEOUT_MS = 25000;
const ATTEMPT_TIMEOUT_MS = 100000;

const QUOTA_MESSAGE =
  "The AI model's free daily quota is used up. Try again after the daily reset " +
  "(around midnight UTC), or add credits at openrouter.ai/settings/credits.";

function modelFor(attempt, models = TRIP_MODEL_POOL) {
  return models[(attempt - 1) % models.length];
}

// Classify an OpenRouter error response
function responseError(status, text) {
  const error = new Error(`LLM error ${status}: ${text.slice(0, 500)}`);
  error.quotaExhausted = /per-day|per day|free-models-per-day/i.test(text);
  error.modelUnavailable =
    !error.quotaExhausted &&
    (status === 404 ||
      status === 402 ||
      /model is unavailable|not available for free|no endpoints found|use this slug instead/i.test(
        text
      ));
  error.retryable =
    !error.quotaExhausted &&
    (error.modelUnavailable || status === 400 || status === 408 || status === 429 || status >= 500);
  return error;
}

// One streamed completion
async function callModel(prompt, maxTokens, attempt = 1, options = {}) {
  if (!process.env.LLM_KEY || !process.env.LLM_URL || !hasConfiguredModel()) {
    throw httpError(
      "LLM_URL, LLM_KEY and LLM_MODEL (or LLM_MODEL_PREFERRED) must be set in .env",
      503
    );
  }

  const attemptModel = modelFor(attempt, options.models);
  const idleMs = options.idleMs || (isPaid(attemptModel) ? PAID_IDLE_MS : IDLE_TIMEOUT_MS);
  const hardMs = options.hardMs || ATTEMPT_TIMEOUT_MS;
  const reasoning =
    options.reasoning === undefined && isPaid(attemptModel)
      ? { enabled: false }
      : options.reasoning;

  const release = reserve(attemptModel);
  if (!release) {
    const error = new Error(`${attemptModel} skipped: the daily paid limit is reached`);
    error.retryable = true;
    error.budget = true;
    throw error;
  }

  const controller = new AbortController();
  let idleTimer = null;
  let timedOut = null;
  let content = "";

  const armIdle = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      timedOut = timedOut || "idle";
      controller.abort();
    }, idleMs);
  };
  const hardTimer = setTimeout(() => {
    timedOut = timedOut || "slow";
    controller.abort();
  }, hardMs);
  hardTimer.unref?.();

  const timeoutError = () => {
    const error = new Error(
      timedOut === "idle"
        ? `${attemptModel} stopped responding for ${Math.round(idleMs / 1000)}s`
        : `${attemptModel} took longer than ${Math.round(hardMs / 1000)}s`
    );
    error.timeout = true;
    error.retryable = true;
    error.partial = content;
    return error;
  };

  try {
    armIdle();
    const res = await fetch(process.env.LLM_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${process.env.LLM_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: attemptModel,
        messages: [{ role: "user", content: prompt }],
        max_tokens: maxTokens,
        temperature: 0.2,
        ...(reasoning === null ? {} : { reasoning: reasoning || { effort: "low" } }),
        ...(options.json === false ? {} : { response_format: { type: "json_object" } }),
        ...(isPaid(attemptModel) ? { usage: { include: true } } : {}),
        stream: true,
      }),
    });

    if (!res.ok) throw responseError(res.status, await res.text());

    const type = res.headers.get("content-type") || "";

    if (!type.includes("text/event-stream")) {
      armIdle();
      const data = await res.json();
      const choice = data.choices?.[0];
      content = choice?.message?.content || "";
      recordSpend(attemptModel, data.usage);
      return { content, finishReason: choice?.finish_reason, model: data.model, usage: data.usage };
    }

    let finishReason = null;
    let model = attemptModel;
    let usage = null;
    let buffer = "";
    const reader = res.body.getReader();
    const decoder = new TextDecoder();

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      armIdle();
      buffer += decoder.decode(value, { stream: true });

      let lineBreak;
      while ((lineBreak = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, lineBreak).trim();
        buffer = buffer.slice(lineBreak + 1);
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;

        let event;
        try {
          event = JSON.parse(payload);
        } catch (e) {
          continue;
        }
        if (event.error) {
          const message = JSON.stringify(event.error).slice(0, 300);
          const error = new Error(`LLM stream error: ${message}`);
          error.quotaExhausted = /per-day|free-models-per-day/i.test(message);
          error.retryable = !error.quotaExhausted;
          throw error;
        }
        if (event.model) model = event.model;
        if (event.usage) usage = event.usage;
        const choice = event.choices?.[0];
        if (choice?.delta?.content) {
          content += choice.delta.content;
          if (options.onDelta) options.onDelta(choice.delta.content);
        }
        if (choice?.finish_reason) finishReason = choice.finish_reason;
      }
    }

    recordSpend(attemptModel, usage);
    return { content, finishReason, model, usage };
  } catch (e) {
    if (timedOut && controller.signal.aborted) throw timeoutError();
    throw e;
  } finally {
    clearTimeout(idleTimer);
    clearTimeout(hardTimer);
    release();
  }
}

// Try models in turn until one works
async function tryModels({ pool, tries, label, run, stopOn = (e) => e.quotaExhausted, onFail }) {
  let lastError;
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      return await run(attempt);
    } catch (e) {
      lastError = e;
      console.error(
        `${label} ATTEMPT ${attempt}/${tries} via ${modelFor(attempt, pool)} failed:`,
        e.message
      );
      const rescued = onFail ? await onFail(e, attempt) : undefined;
      if (rescued !== undefined) return rescued;
      if (stopOn(e)) break;
    }
  }
  throw lastError || new Error(`${label} failed`);
}

// User-facing version of a model failure
function friendlyModelError(error, slowMessage) {
  if (error?.quotaExhausted) return httpError(QUOTA_MESSAGE, 503);
  if (error?.timeout) return httpError(slowMessage, 504);
  return error;
}

module.exports = { callModel, tryModels, friendlyModelError, modelFor, QUOTA_MESSAGE };
