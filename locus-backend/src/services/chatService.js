const { PAID_MODELS, PAID_CHAT_MODELS, FREE_CHAT_POOL } = require("../llm/models");
const { activePaid } = require("../llm/spend");
const { callModel, tryModels, friendlyModelError } = require("../llm/client");
const { askPrompt, editPrompt, todayIndex, wantsWeather } = require("../prompts/chatPrompt");
const { weatherForTrip } = require("./weatherService");
const { extractJson } = require("../utils/json");
const { httpError } = require("../utils/httpError");

const ASK_TOKENS = 900;
const EDIT_TOKENS = [8000, 8000, 12000];
const CHAT_ATTEMPTS = 3;
const CHAT_IDLE_TIMEOUT_MS = 12000;
const CHAT_HARD_TIMEOUT_MS = 45000;
const EDIT_IDLE_TIMEOUT_MS = 20000;
const EDIT_HARD_TIMEOUT_MS = 90000;
const MAX_MESSAGE_CHARS = 2000;

const plain = (text) => String(text || "").replace(/[*#_`]+/g, "");

// Paid first, then free
function chatPool() {
  const paid = PAID_CHAT_MODELS.length ? PAID_CHAT_MODELS : PAID_MODELS;
  return [...new Set([...activePaid(paid), ...FREE_CHAT_POOL])];
}

function triesFor(pool) {
  return Math.min(pool.length, CHAT_ATTEMPTS + (pool.length - FREE_CHAT_POOL.length));
}

function checkRequest(trip, message) {
  if (!trip?.days?.length) throw httpError("There is no trip to talk about yet", 400);
  const question = String(message || "").trim();
  if (!question) throw httpError("The message is empty", 400);
  if (question.length > MAX_MESSAGE_CHARS) throw httpError("The message is too long", 400);
  return question;
}

async function askLoki({ trip, message, history = [], onDelta, voice = false, now = "" }) {
  const weather = wantsWeather(message) ? await weatherForTrip(trip, todayIndex(trip, now)) : "";
  const prompt = askPrompt(trip, message, history, weather, { voice, now });
  const onPlainDelta = onDelta
    ? (chunk) => {
        const clean = plain(chunk);
        if (clean) onDelta(clean);
      }
    : undefined;
  const pool = chatPool();

  try {
    return await tryModels({
      pool,
      tries: triesFor(pool),
      label: "LOKI ASK",
      run: async (attempt) => {
        const out = await callModel(prompt, ASK_TOKENS, attempt, {
          models: pool,
          json: false,
          reasoning: { enabled: false },
          idleMs: CHAT_IDLE_TIMEOUT_MS,
          hardMs: CHAT_HARD_TIMEOUT_MS,
          onDelta: onPlainDelta,
        });
        const answer = plain(out.content).trim();
        if (!answer) throw new Error("the assistant returned no answer");
        return { answer };
      },
      // A cut-off answer is still an answer
      onFail: (e) =>
        e.partial && plain(e.partial).trim() ? { answer: plain(e.partial).trim() } : undefined,
    });
  } catch (e) {
    throw friendlyModelError(e, "Loki was too slow to answer. Please ask again.");
  }
}

function applyDayEdits(json, original) {
  const changes = Array.isArray(json?.days) ? json.days : [];
  if (!Array.isArray(original?.days) || !original.days.length) return null;

  const byId = new Map(original.days.map((d) => [Number(d.id), d]));
  const rewritten = new Map();

  for (const change of changes) {
    const source = byId.get(Number(change?.id));
    if (!source) continue;

    const items = (Array.isArray(change.items) ? change.items : [])
      .filter((it) => it && (it.title || it.time))
      .map((it, i) => ({
        ...(source.items?.[i] || {}),
        time: it.time || source.items?.[i]?.time || "",
        title: it.title || "",
        description: it.description || "",
        lat: Number.isFinite(Number(it.lat)) ? Number(it.lat) : source.items?.[i]?.lat,
        lng: Number.isFinite(Number(it.lng)) ? Number(it.lng) : source.items?.[i]?.lng,
      }));

    if (items.length) rewritten.set(Number(change.id), { ...source, items });
  }

  if (!rewritten.size) return null;
  return { ...original, days: original.days.map((d) => rewritten.get(Number(d.id)) || d) };
}

async function editTrip(trip, question) {
  const prompt = editPrompt(trip, question);
  const pool = chatPool();

  try {
    return await tryModels({
      pool,
      tries: triesFor(pool),
      label: "TRIP EDIT",
      stopOn: (e) => e.retryable === false || e.quotaExhausted,
      run: async (attempt) => {
        const out = await callModel(
          prompt,
          EDIT_TOKENS[Math.min(attempt - 1, EDIT_TOKENS.length - 1)],
          attempt,
          {
            models: pool,
            reasoning: { enabled: false },
            idleMs: EDIT_IDLE_TIMEOUT_MS,
            hardMs: EDIT_HARD_TIMEOUT_MS,
          }
        );
        const json = extractJson(out.content);
        const updated = applyDayEdits(json, trip);
        if (!updated) throw new Error("the updated plan came back incomplete");

        console.log(`TRIP EDIT OK via ${out.model} (${json.days.length} day(s) changed)`);
        return {
          answer:
            (typeof json.answer === "string" && json.answer.trim()) ||
            "Done - I updated your plan. Open the timeline to see the new schedule.",
          trip: updated,
        };
      },
    });
  } catch (e) {
    throw friendlyModelError(e, "The edit took too long. Ask for a smaller change and try again.");
  }
}

async function chatAboutTrip({ trip, message, mode = "ask", history = [], now = "" }) {
  const question = checkRequest(trip, message);
  if (mode === "edit") return editTrip(trip, question);
  return askLoki({ trip, message: question, history, now });
}

async function chatAboutTripStream({
  trip,
  message,
  history = [],
  onDelta,
  voice = false,
  now = "",
}) {
  const question = checkRequest(trip, message);
  return askLoki({ trip, message: question, history, onDelta, voice, now });
}

module.exports = { chatAboutTrip, chatAboutTripStream, applyDayEdits, chatPool };
