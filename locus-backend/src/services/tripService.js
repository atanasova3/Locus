const {
  isPaid,
  PAID_MODELS,
  PROVEN_DAY_MODELS,
  CHAT_MODELS,
  TRIP_MODEL_POOL,
  DAY_MODELS,
} = require("../llm/models");
const { activePaid } = require("../llm/spend");
const { callModel, tryModels, friendlyModelError } = require("../llm/client");
const { buildPrompt, basePrompt } = require("../prompts/tripPrompt");
const { extractJson } = require("../utils/json");
const { httpError } = require("../utils/httpError");

const MAX_TRIP_DAYS = 7;

const PAID_ATTEMPT_TIMEOUT_MS = 60000;
const PAID_RACE_STAGGER_MS = 25000;
const CHUNK_DAYS = 1;
const TOKENS_PER_ATTEMPT = [16000, 16000, 24000, 32000];
const TRIP_DEADLINE_MS = 300000;

// Model race
const RACE_STAGGER_MS = 15000;
const MAX_PARALLEL_ATTEMPTS = 2;
const PARALLEL_ATTEMPT_TIMEOUT_MS = 55000;
const PROVEN_ATTEMPT_TIMEOUT_MS = 90000;
const BASE_IDLE_MS = 15000;
const BASE_TIMEOUT_MS = 30000;
const ATTEMPTS = Math.min(DAY_MODELS.length, 6);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const itemCount = (days) => days.reduce((n, d) => n + d.items.length, 0);

// Check the wizard answers
function validateAnswers(answers) {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
    throw httpError("The trip answers are missing.", 400);
  }
  const days = answers.days === undefined ? 3 : Number(answers.days);
  if (!Number.isInteger(days) || days < 1 || days > MAX_TRIP_DAYS) {
    throw httpError(`A trip can be 1 to ${MAX_TRIP_DAYS} days long.`, 400);
  }
  if (answers.checkIn !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(answers.checkIn))) {
    throw httpError("The check-in date is not valid.", 400);
  }
  return { ...answers, days };
}

async function chooseBase(a) {
  const prompt = basePrompt(a);
  const paidNow = activePaid();
  const pool = [...new Set([...paidNow, ...PROVEN_DAY_MODELS, ...CHAT_MODELS, ...TRIP_MODEL_POOL])];
  const tries = paidNow.length ? Math.min(pool.length, paidNow.length + 1) : 2;

  try {
    return await tryModels({
      pool,
      tries,
      label: "BASE LOOKUP",
      run: async (attempt) => {
        const out = await callModel(prompt, 4000, attempt, {
          models: pool,
          idleMs: BASE_IDLE_MS,
          hardMs: BASE_TIMEOUT_MS,
        });
        if (out.finishReason === "length") throw new Error("base lookup was cut off");
        const json = extractJson(out.content);
        if (!json.base) throw new Error("base lookup returned no base");
        return [json.base, json.hotelArea].filter(Boolean).join(" - hotel area: ");
      },
      onFail: async (e, attempt) => {
        if (!e.quotaExhausted && !isPaid(pool[attempt % pool.length])) await sleep(2500 * attempt);
      },
    });
  } catch (e) {
    console.error("BASE LOOKUP FAILED (continuing without it):", e.message);
    return "";
  }
}

function usableDays(json, from, to) {
  const expected = to - from + 1;
  const days = (Array.isArray(json.days) ? json.days : []).filter(
    (d) => Array.isArray(d.items) && d.items.length > 0
  );
  return days.length >= expected ? days : null;
}

function salvageDays(text, from, to) {
  try {
    const days = usableDays(extractJson(text), from, to);
    if (!days || days.some((d) => d.items.length < 8)) return null;
    return days;
  } catch (e) {
    return null;
  }
}

async function runDayAttempt(prompt, from, to, attempt, state, models, attempts) {
  const started = Date.now();
  const seconds = () => ((Date.now() - started) / 1000).toFixed(1);
  const tokens = TOKENS_PER_ATTEMPT[(attempt - 1) % TOKENS_PER_ATTEMPT.length];
  const model = models[(attempt - 1) % models.length];

  try {
    const out = await callModel(prompt, tokens, attempt, {
      models,
      hardMs: isPaid(model)
        ? PAID_ATTEMPT_TIMEOUT_MS
        : PROVEN_DAY_MODELS.includes(model)
          ? PROVEN_ATTEMPT_TIMEOUT_MS
          : PARALLEL_ATTEMPT_TIMEOUT_MS,
    });

    if (out.finishReason === "length") {
      const error = new Error(
        `days ${from}-${to} were cut off (finish_reason=length, ` +
          `${out.usage?.completion_tokens ?? "?"} completion tokens)`
      );
      error.partial = out.content;
      throw error;
    }

    const json = extractJson(out.content);
    const days = usableDays(json, from, to);
    if (!days) {
      const count = Array.isArray(json.days) ? json.days.length : 0;
      throw new Error(`days ${from}-${to} returned ${count} of ${to - from + 1} day(s)`);
    }

    console.log(
      `TRIP DAYS ${from}-${to} OK via ${out.model} after ${seconds()}s ` +
        `(${days.length} day(s), ${itemCount(days)} items)`
    );
    return days;
  } catch (e) {
    state.lastError = e;

    // Keep the best partial answer
    const salvaged = e.partial ? salvageDays(e.partial, from, to) : null;
    if (salvaged && itemCount(salvaged) > (state.fallback ? itemCount(state.fallback) : -1)) {
      state.fallback = salvaged;
    }

    console.error(
      `TRIP ATTEMPT ${attempt}/${attempts} (${model}) days ${from}-${to} failed after ${seconds()}s:`,
      e.message
    );
    throw e;
  }
}

// Race models for one range of days
async function generateDayRange(a, base, from, to, deadlineAt = Infinity) {
  const prompt = buildPrompt(a, { from, to, base });
  const state = { fallback: null, lastError: null };

  const paidNow = activePaid();
  const models = [...new Set([...paidNow, ...DAY_MODELS])];
  const attempts = Math.min(models.length, paidNow.length + ATTEMPTS);
  const modelOf = (attempt) => models[(attempt - 1) % models.length];

  const inflight = new Map();
  let nextAttempt = 1;

  const start = () => {
    const attempt = nextAttempt++;
    const running = runDayAttempt(prompt, from, to, attempt, state, models, attempts);
    running.catch(() => {});
    inflight.set(attempt, running);
  };

  start();

  while (inflight.size) {
    const pending = [...inflight.entries()].map(([attempt, promise]) =>
      promise.then(
        (days) => ({ attempt, days }),
        (error) => ({ attempt, error })
      )
    );

    const outcome = await Promise.race([
      ...pending,
      new Promise((resolve) => {
        const stagger = [...inflight.keys()].every((n) => isPaid(modelOf(n)))
          ? PAID_RACE_STAGGER_MS
          : RACE_STAGGER_MS;
        const timer = setTimeout(() => resolve({ stagger: true }), stagger);
        timer.unref?.();
      }),
    ]);

    if (outcome.days) return outcome.days;

    if (outcome.attempt) inflight.delete(outcome.attempt);

    const canStartAnother =
      nextAttempt <= attempts &&
      inflight.size < MAX_PARALLEL_ATTEMPTS &&
      Date.now() + 5000 < deadlineAt &&
      !(outcome.error && outcome.error.retryable === false);

    if (canStartAnother) {
      if (outcome.error && !outcome.error.timeout) {
        if (outcome.error.quotaExhausted) {
          nextAttempt = attempts + 1;
        } else if (!isPaid(modelOf(nextAttempt))) {
          await sleep(20000);
        }
      }
      if (nextAttempt <= attempts) start();
    }
  }

  if (state.fallback) {
    console.log(
      `TRIP DAYS ${from}-${to} OK (salvaged from a partial answer, ${itemCount(state.fallback)} items)`
    );
    return state.fallback;
  }

  throw state.lastError || new Error(`could not plan days ${from}-${to}`);
}

function buildTrip(answers, base, days) {
  const totalDays = answers.days;
  const letters = ["S", "M", "T", "W", "T", "F", "S"];
  const start = answers.checkIn ? new Date(answers.checkIn + "T00:00:00") : new Date();
  const baseName = (base || "").split(" - hotel area")[0];
  const baseCity = baseName.split(",")[0].trim();

  const towns = [];
  [baseCity, ...days.map((d) => d.town)].forEach((name) => {
    const clean = typeof name === "string" ? name.trim() : "";
    if (clean && !towns.some((t) => t.toLowerCase() === clean.toLowerCase())) towns.push(clean);
  });

  return {
    title: base
      ? `${totalDays} days in ${baseName}`
      : `${totalDays} days in ${answers.destination || "your destination"}`,
    destination: answers.destination || "",
    towns,
    days: days.map((d, i) => {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      return {
        ...d,
        id: i + 1,
        day: i + 1,
        date: String(date.getDate()),
        weekday: letters[date.getDay()],
      };
    }),
  };
}

async function generateTrip(rawAnswers) {
  const answers = validateAnswers(rawAnswers);
  const totalDays = answers.days;
  const base = await chooseBase(answers);

  const ranges = [];
  for (let from = 1; from <= totalDays; from += CHUNK_DAYS) {
    ranges.push([from, Math.min(from + CHUNK_DAYS - 1, totalDays)]);
  }

  const perDayMs = Math.max(85000, Math.floor(TRIP_DEADLINE_MS / ranges.length) - 15000);
  const tripDeadlineAt = Date.now() + TRIP_DEADLINE_MS;

  // Paid: all days at once. Free: one by one
  const planDays = async () => {
    if (activePaid(PAID_MODELS).length) {
      return Promise.all(
        ranges.map(([from, to]) => generateDayRange(answers, base, from, to, tripDeadlineAt))
      );
    }
    const planned = [];
    for (let i = 0; i < ranges.length; i++) {
      const [from, to] = ranges[i];
      planned.push(
        await generateDayRange(answers, base, from, to, Date.now() + perDayMs * (ranges.length - i))
      );
    }
    return planned;
  };

  const allDays = planDays();
  allDays.catch(() => {});
  const deadline = new Promise((_, reject) => {
    const timer = setTimeout(() => {
      const error = new Error(
        `The AI took longer than ${Math.round(TRIP_DEADLINE_MS / 1000)}s to plan the trip`
      );
      error.timeout = true;
      reject(error);
    }, TRIP_DEADLINE_MS);
    timer.unref?.();
  });

  let batches;
  try {
    batches = await Promise.race([allDays, deadline]);
  } catch (e) {
    throw friendlyModelError(
      e,
      "The AI model was too slow to answer. Please try generating again."
    );
  }

  const days = batches
    .flat()
    .sort((x, y) => (Number(x.day) || 0) - (Number(y.day) || 0))
    .slice(0, totalDays);

  if (!days.length) throw new Error("Invalid trip format");

  return buildTrip(answers, base, days);
}

module.exports = { generateTrip, validateAnswers, buildTrip, buildPrompt, MAX_TRIP_DAYS };
