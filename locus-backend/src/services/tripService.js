const { weatherForTrip } = require("./weatherService");

const MODEL = process.env.LLM_MODEL;
const PREFERRED_MODELS = (process.env.LLM_MODEL_PREFERRED || "")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

// Chat answers need to feel quick, so they draw from their own pool of fast
// models and never sleep between attempts. Trip generation keeps the big pool.
const CHAT_MODELS = (process.env.LLM_MODEL_CHAT || "")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

// Paid models (OpenRouter credits) answer a full day in 4-12s for well under a
// cent and are not rate-limited like the free pool, so they go first and every
// day is planned at the same time. Leave LLM_MODEL_PAID empty to use only the
// free models.
const PAID_MODELS = (process.env.LLM_MODEL_PAID || "")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);
// Loki's answers: chosen in a side-by-side test for correct, natural Bulgarian
// and English answers in about a second. Falls back to LLM_MODEL_PAID.
const PAID_CHAT_MODELS = (process.env.LLM_MODEL_PAID_CHAT || "")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);
// The tour guide only retells facts it is given, so a cheap, quick model is enough.
const PAID_GUIDE_MODELS = (process.env.LLM_MODEL_PAID_GUIDE || "")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);
const isPaid = (model) =>
  PAID_MODELS.includes(model) ||
  PAID_CHAT_MODELS.includes(model) ||
  PAID_GUIDE_MODELS.includes(model);

// Spending guard: what the paid models cost today is added up from OpenRouter's
// own usage report, and once it passes the daily cap only free models are used
// until the next day (UTC). The total lives in memory, so a restart resets it.
const PAID_DAILY_LIMIT_USD = Number(process.env.LLM_PAID_DAILY_LIMIT_USD) || 0.5;
const spend = { day: "", usd: 0, warned: "" };

function today() {
  return new Date().toISOString().slice(0, 10);
}

function rollSpendDay() {
  if (spend.day !== today()) Object.assign(spend, { day: today(), usd: 0 });
}

function recordSpend(model, usage) {
  const cost = Number(usage?.cost);
  if (!isPaid(model) || !Number.isFinite(cost) || cost <= 0) return;
  rollSpendDay();
  spend.usd += cost;
}

// The paid models that may still be used today, in their configured order.
function activePaid(models = PAID_MODELS) {
  rollSpendDay();
  if (spend.usd < PAID_DAILY_LIMIT_USD) return models;
  if (spend.warned !== spend.day) {
    spend.warned = spend.day;
    console.error(
      `PAID MODELS PAUSED: $${spend.usd.toFixed(4)} spent today ` +
        `(limit $${PAID_DAILY_LIMIT_USD}), using free models until tomorrow (UTC)`
    );
  }
  return [];
}
const PAID_IDLE_MS = 20000;
const PAID_ATTEMPT_TIMEOUT_MS = 60000;
const PAID_RACE_STAGGER_MS = 25000;

// One day per request: a detailed day is 11-14 described items and two days in
// one answer get cut off (finish_reason=length) even at 24k tokens. Free models
// cost no credits, only the daily free-request allowance, so parallel single
// days are the reliable way.
const CHUNK_DAYS = 1;
const TOKENS_PER_ATTEMPT = [16000, 16000, 24000, 32000];
const IDLE_TIMEOUT_MS = 25000;
const ATTEMPT_TIMEOUT_MS = 100000;
const TRIP_DEADLINE_MS = 300000;

// A day is planned by racing two models instead of waiting out one stalled
// answer after another: the second starts when the first has been silent for a
// while, and whichever writes a usable day first ends the wait.
const RACE_STAGGER_MS = 15000;
const MAX_PARALLEL_ATTEMPTS = 2;
// Most free models answer a small prompt but stall on a full day of plan, so a
// silent one is dropped early and the next model gets its turn.
const PARALLEL_ATTEMPT_TIMEOUT_MS = 55000;
// The two models that write full days are worth waiting for.
const PROVEN_ATTEMPT_TIMEOUT_MS = 90000;
// The home base is a two-field JSON answer, so it belongs to the fast pool.
const BASE_IDLE_MS = 15000;
const BASE_TIMEOUT_MS = 30000;

function list(x) {
  return Array.isArray(x) ? x.join(", ") : x;
}

function travelInfo(a) {
  const travel = a.travel && typeof a.travel === "object" ? a.travel : null;
  const fallbackMode = Array.isArray(a.transport) ? a.transport[0] : a.transport;
  const mode = String(travel?.mode || fallbackMode || "flight").toLowerCase();
  const journey = (leg) => {
    if (!leg) return "";
    if (leg.booked) {
      const times = [
        leg.departTime ? `departs ${leg.departTime}` : "",
        leg.arriveTime ? `arrives ${leg.arriveTime}` : "",
      ].filter(Boolean);
      return times.length
        ? `already booked, ${times.join(", ")} (local times)`
        : "already booked, times not given";
    }
    return "not booked yet - recommend the best ticket and times to book";
  };

  return {
    origin: typeof travel?.origin === "string" ? travel.origin.trim() : "",
    mode,
    outbound: journey(travel?.outbound),
    inbound: journey(travel?.inbound),
    specifications:
      (typeof travel?.specifications === "string" && travel.specifications.trim()) ||
      a.specifications ||
      "",
  };
}

function profileLines(a) {
  const travel = travelInfo(a);

  return [
    ["Destination country", a.destination],
    ["Check-in date", a.checkIn],
    ["Check-out date", a.checkOut],
    ["Number of days", a.days],
    ["Adults", a.adults],
    ["Children", a.children],
    ["Rooms", a.rooms],
    ["Travel style", list(a.style)],
    ["Total budget (EUR)", list(a.budget)],
    ["Transport", list(a.transport)],
    ["Accommodation", list(a.accommodation)],
    ["Interests", list(a.interests)],
    ["Preferred pace", list(a.pace)],
    ["Things to avoid", list(a.avoid)],
    ["Most important to the traveler", a.priority],
    ["Travelling from (home town)", travel.origin],
    ["Journey to the destination", travel.outbound],
    ["Journey back home", travel.inbound],
    ["Traveler's own specifications", travel.specifications],
  ]
    .filter(
      ([, v]) =>
        v !== undefined &&
        v !== null &&
        v !== "" &&
        !(Array.isArray(v) && v.length === 0)
    )
    .map(([label, v]) => `- ${label}: ${v}`)
    .join("\n");
}

function paceRules(a) {
  const pace = String(list(a.pace) || "Balanced");
  return {
    pace,
    stopsPerDay: /relax/i.test(pace)
      ? "2-3 sightseeing stops"
      : /pack/i.test(pace)
      ? "5-6 sightseeing stops"
      : "3-4 sightseeing stops",
    restLength: /relax/i.test(pace)
      ? "a long rest of 60-90 minutes"
      : /pack/i.test(pace)
      ? "one short coffee break of 15-20 minutes"
      : "a rest of 30-45 minutes",
  };
}

function buildPrompt(a, opts = {}) {
  const totalDays = a.days || 3;
  const { from, to, base } = opts;
  const chunk = Number.isInteger(from) && Number.isInteger(to);
  const dayCount = chunk ? to - from + 1 : totalDays;
  const { pace, stopsPerDay, restLength } = paceRules(a);
  const travel = travelInfo(a);

  const dayNumbers = Array.from({ length: dayCount }, (_, i) => from + i);
  const dayList = dayNumbers.join(" and ");
  const task = chunk
    ? `Write day${dayCount > 1 ? "s " + dayList : " " + from} of a ${totalDays}-day trip: exactly ${dayCount} day${dayCount > 1 ? "s" : ""}, numbered ${dayNumbers.join(", ")}. Other requests write the other days, so return only day${dayCount > 1 ? "s " + dayList : " " + from}.\n` +
      `Treat day ${dayList} as the real position in the trip: choose different parts of the base city or region than the other days. Day 1 must follow the arrival journey from the traveler's home town, the middle days are the fullest, and the last day must follow the return journey home.`
    : `Build a complete plan for exactly ${totalDays} days, starting with the journey from the traveler's home town and ending with the journey back home.`;

  const baseLine = base
    ? `\nBASE (fixed for the whole trip, do not change it): ${base}. Every full day starts and ends at the accommodation there (the first day starts on the way there and the last day ends on the way home), and every stop must be reachable within the city or as a realistic day trip.`
    : `\nThe destination is a country, not a city: choose ONE base city or region as the home base (and the hotel area) and keep each day's stops close together so the travel times are realistic.`;

  const journeyRules = travel.origin
    ? `\nTHE JOURNEY TO AND FROM THE DESTINATION (hard requirements):
- The trip starts at the traveler's home in ${travel.origin}, NOT at the hotel. Day 1 opens with waking up at home, leaving home, getting to the departure point, the ${travel.mode} journey${travel.outbound ? ` (${travel.outbound})` : ""}, the arrival, and the transfer from the arrival point to the hotel with the real travel minutes and mode, then check-in.
- Plan the rest of day 1 strictly from the calculated arrival time at the hotel: lunch and 2\u20133 light stops if several hours remain before dinner, a single nearby stop if about 3 hours remain, and nothing but check-in, a nearby dinner and bed if the traveler reaches the hotel after 18:00. Never place sightseeing before the arrival.
- Every day that moves to another town must contain its own travel items: departure time, mode, travel minutes and arrival time, with the stops of that day fitted after the arrival.
- The last day ends at home: check out, transfer to the departure point, the ${travel.mode === "car" ? "drive" : travel.mode} journey${travel.inbound ? ` (${travel.inbound})` : ""}, and arrival back in ${travel.origin}. Put no sightseeing after the departure of the return journey; if it is not booked yet, state the departure and arrival times the traveler should book.`
    : "";

  const itemShape = `{"time":"07:30 AM","title":"Wake up","description":"string","lat":41.8902,"lng":12.4922}`;
  const shape = chunk
    ? `{"days":[${dayNumbers
        .map((n) => `{"day":${n},"town":"string","items":[${itemShape}]}`)
        .join(",")}]}`
    : `{"title":"string","destination":"string","days":[{"day":1,"town":"string","items":[${itemShape}]}]}`;

  return `You are a meticulous travel planner writing a practical, hour-by-hour trip plan.

TRAVELER PROFILE:
${profileLines(a)}

TASK:
${task}${baseLine}${journeyRules}
Every day must be filled out in full detail, in chronological order, from waking up to going to bed.

EVERY DAY MUST CONTAIN THESE STEPS, IN THIS ORDER (on the first day the journey and the arrival replace steps 1-3, with breakfast at home or on the way; on the last day the return journey replaces everything after dinner, as described above):
1. Wake up - the exact time, calculated backwards from the first sightseeing stop, including breakfast and the travel time to that stop.
2. Breakfast - say clearly whether it is the hotel breakfast (and in which hotel area/neighbourhood) or a named nearby cafe, bakery or market, with one concrete thing to order. Keep it consistent with the budget.
3. Leave the hotel - the exact departure time, the transport mode and the real travel time to the first sightseeing stop (e.g. "18 min walk", "9 min metro line M2").
4. Morning sightseeing - what to look at or do at each place, tied to the traveler's chosen interests, and how long to spend there (e.g. "45 min inside, skip the queue on the north side").
5. Travel between stops - a separate line stating the minutes and the mode between consecutive places, so the plan is walkable and the times add up.
6. Lunch - a specific named restaurant, cafe, market hall or street-food spot near the morning stops, with a dish idea and a rough price that matches the budget.
7. Afternoon sightseeing - more stops tied to the interests, with what to see and how long it takes.
8. Rest - ${restLength}, and say exactly where to rest (hotel room, a named park, a named cafe with a view). Place it where the day is naturally tiring.
9. Late afternoon - one more stop, a viewpoint, a market, or free time to wander, chosen from the interests.
10. Dinner - a named restaurant with cuisine/dish suggestions near the last stop of the day, priced to the budget; if the accommodation includes dinner, say so instead.
11. Wind down / bed - the bedtime, calculated from the next day's wake up time, plus one practical note (lay out clothes, charge phone, buy tickets online).

RULES:
- Times must be chronological, realistic and must never overlap: departure time + travel time = arrival time of the next stop. State the travel minutes on every move.
- Each day object also has a "town" field: the real city or town where that day's stops are (the home base city, or the town of a day trip).
- Adapt the day to the pace (${pace}): ${stopsPerDay} per day and ${restLength}; with a packed pace keep meals quick and close together, with a relaxed pace leave gaps and long meals.
- Match every choice strictly: travel style, budget, transport, accommodation, interests, pace and priority. Never include anything listed under "Things to avoid".
- The traveler's own specifications (city, booked hotel, terminal, luggage) are hard requirements: build the days around them and never contradict or replace them.
- Booked outbound and return times are fixed: the first and last day must be built backwards and forwards from them, and the traveler can never be sightseeing while travelling.
- Use real, existing places with real coordinates. For wake up, hotel breakfast and bedtime items, reuse the coordinates of the accommodation area.
- Descriptions must be specific and useful (1-3 sentences): name the place, what to see or eat, how long it takes, and the travel time/mode to the next step. No generic filler like "explore the city".

Respond ONLY with a raw JSON object. No explanations, no markdown code blocks.

JSON format:
${shape}

Give 11-14 items per day (8-14 on the first and last day when the journey takes most of it), each with a short title (max 8 words) and the detailed description. Use the time format "07:30 AM".`;
}

function extractJson(text) {
  const clean = (text || "")
    .replace(/<think[\s\S]*?<\/think>/g, "")
    .replace(/```json|```/g, "")
    .trim();
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Model returned no JSON");

  const body = clean.slice(start, end + 1);
  try {
    return JSON.parse(body);
  } catch (e) {
    const repaired = repairJson(body);
    if (!repaired) throw e;
    return repaired;
  }
}

// Close a JSON object that the model stopped writing in the middle of, so the
// complete items in it are still usable.
function repairJson(body) {
  for (let cutIndex = body.length; cutIndex > 1; cutIndex = body.lastIndexOf("},{", cutIndex - 4)) {
    if (cutIndex === -1) return null;
    const head = body.slice(0, cutIndex);
    const closed = closeContainers(head);
    if (!closed) continue;
    try {
      return JSON.parse(closed);
    } catch (e) {
      // try a shorter cut
    }
  }
  return null;
}

function closeContainers(text) {
  const stack = [];
  let inString = false;
  let escaped = false;

  for (const ch of text) {
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{" || ch === "[") stack.push(ch);
    else if (ch === "}" || ch === "]") {
      const open = stack.pop();
      if ((ch === "}" && open !== "{") || (ch === "]" && open !== "[")) return null;
    }
  }

  let out = text;
  if (inString) out += '"';
  while (stack.length) out += stack.pop() === "{" ? "}" : "]";
  return out;
}

// Free providers rate-limit, hang or retire a slug without warning, so the day
// planner walks through the widest pool it can: the configured models first and
// then the free models that answered fastest when this list was last checked.
// Tool-only models are left out because they reject a plain prompt.
// Ordered by what actually wrote a full day (11+ described items) in testing:
// the ultra model and the Baidu flash model both finish in ~40s.
const FALLBACK_MODELS = [
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "~recursive/flint-latest:free",
  "recursive/flint-v1.1:free",
  "particle-ai/particle-1:free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3.5-lightning:free",
  "liquid/lfm-3-1.7b:free",
];

// The configured LLM_MODEL may be an auto-router (openrouter/free) that picks
// an unpredictable, often hanging model, so it is only used when no preferred
// model is configured.
const TRIP_MODEL_POOL = (() => {
  const pool = PREFERRED_MODELS.length ? PREFERRED_MODELS : [MODEL].filter(Boolean);
  const seeded = [...pool, ...CHAT_MODELS, ...FALLBACK_MODELS];
  return [...new Set(seeded)].filter((m) => !/toolcall/i.test(m));
})();

// These two wrote a full day (11-21 described items) in testing, so every day
// starts with them and only falls back to the rest of the pool afterwards.
const PROVEN_DAY_MODELS = [
  "baidu/ernie-5.5-flash-preview:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
].filter(Boolean);

const DAY_MODELS = [
  ...PROVEN_DAY_MODELS,
  ...TRIP_MODEL_POOL.filter((m) => !PROVEN_DAY_MODELS.includes(m)),
];

// The pool has more slugs than one day is allowed to spend time on.
const ATTEMPTS = Math.min(DAY_MODELS.length, 6);

function modelForAttempt(attempt) {
  return TRIP_MODEL_POOL[Math.min(attempt - 1, TRIP_MODEL_POOL.length - 1)];
}

async function callModel(prompt, maxTokens, attempt = 1, options = {}) {
  const attemptModel = options.models
    ? options.models[(attempt - 1) % options.models.length]
    : modelForAttempt(attempt);
  const idleMs = options.idleMs || (isPaid(attemptModel) ? PAID_IDLE_MS : IDLE_TIMEOUT_MS);
  const hardMs = options.hardMs || ATTEMPT_TIMEOUT_MS;
  // Paid models answer fastest with no hidden reasoning at all.
  const reasoning =
    options.reasoning === undefined && isPaid(attemptModel)
      ? { enabled: false }
      : options.reasoning;
  if (!process.env.LLM_KEY || !process.env.LLM_URL || !MODEL) {
    throw new Error("LLM_URL, LLM_KEY or LLM_MODEL missing in .env");
  }

  const controller = new AbortController();
  let idleTimer = null;
  let timedOut = null;
  // Declared outside the try so a timed-out attempt can still salvage what arrived.
  let content = "";

  // Any byte from the model restarts the idle clock; silence means it is hung.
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
        // Reasoning models otherwise spend the whole output budget thinking and
        // the JSON answer gets cut off (finish_reason=length) before the day is written.
        ...(reasoning === null ? {} : { reasoning: reasoning || { effort: "low" } }),
        ...(options.json === false ? {} : { response_format: { type: "json_object" } }),
        ...(isPaid(attemptModel) ? { usage: { include: true } } : {}),
        stream: true,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      const error = new Error(`LLM error ${res.status}: ${text.slice(0, 500)}`);
      // A used-up free daily quota resets on its own; retrying only burns requests.
      error.quotaExhausted = /per-day|per day|free-models-per-day/i.test(text);
      // Free model slugs get retired and rejected with 404/400 while other models
      // in the pool still work, so an unavailable model moves on to the next one.
      // 402 means the credits ran out: the paid model is skipped and the free
      // pool takes over.
      error.modelUnavailable =
        !error.quotaExhausted &&
        (res.status === 404 ||
          res.status === 402 ||
          /model is unavailable|not available for free|no endpoints found|use this slug instead/i.test(
            text
          ));
      error.retryable =
        !error.quotaExhausted &&
        (error.modelUnavailable || res.status === 400 || res.status === 408 || res.status === 429 || res.status >= 500);
      throw error;
    }

    const type = res.headers.get("content-type") || "";

    // Some providers ignore stream:true and answer with a single JSON body.
    if (!type.includes("text/event-stream")) {
      armIdle();
      const data = await res.json();
      const choice = data.choices?.[0];
      content = choice?.message?.content || "";
      recordSpend(attemptModel, data.usage);
      return {
        content,
        finishReason: choice?.finish_reason,
        model: data.model,
        usage: data.usage,
      };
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
  }
}

async function chooseBase(a) {
  const prompt = `You are a travel planner. Pick ONE home base for this trip (a city, or a city plus its region) and the neighbourhood where the traveler should stay, so that the days are practical and the requested cities/interests are covered.

TRAVELER PROFILE:
${profileLines(a)}

Respond ONLY with a raw JSON object, no markdown: {"base":"City, Region, Country","hotelArea":"neighbourhood and why it fits"}`;

  // Short answer, so the models that answer a day reliably go first and the
  // rest of the pool backs them up when they are rate-limited.
  const baseModels = [
    ...new Set([...activePaid(), ...PROVEN_DAY_MODELS, ...CHAT_MODELS, ...TRIP_MODEL_POOL]),
  ];
  const paidNow = activePaid().length;
  const baseAttempts = paidNow ? Math.min(baseModels.length, paidNow + 1) : 2;
  let lastError;
  for (let attempt = 1; attempt <= baseAttempts; attempt++) {
    try {
      const out = await callModel(prompt, 4000, attempt, {
        models: baseModels,
        idleMs: BASE_IDLE_MS,
        hardMs: BASE_TIMEOUT_MS,
      });
      if (out.finishReason === "length") throw new Error("base lookup was cut off");
      const json = extractJson(out.content);
      if (!json.base) throw new Error("base lookup returned no base");
      return [json.base, json.hotelArea].filter(Boolean).join(" - hotel area: ");
    } catch (e) {
      lastError = e;
      console.error(`BASE LOOKUP ATTEMPT ${attempt}/${baseAttempts} failed:`, e.message);
      if (e.quotaExhausted) break;
      const next = baseModels[attempt % baseModels.length];
      if (!isPaid(next)) await new Promise((r) => setTimeout(r, 2500 * attempt));
    }
  }
  console.error("BASE LOOKUP FAILED (continuing without it):", lastError?.message);
  return "";
}

function usableDays(json, from, to) {
  const expected = to - from + 1;
  const days = (Array.isArray(json.days) ? json.days : []).filter(
    (d) => Array.isArray(d.items) && d.items.length > 0
  );
  return days.length >= expected ? days : null;
}

// Recover whole days out of an answer that was cut off mid-way: a half-written
// day is worse than retrying, so every salvaged day needs most of its items.
function salvageDays(text, from, to) {
  try {
    const days = usableDays(extractJson(text), from, to);
    if (!days || days.some((d) => d.items.length < 8)) return null;
    return days;
  } catch (e) {
    return null;
  }
}

async function runDayAttempt(prompt, from, to, attempt, expectedDays, state, models, attempts) {
  const started = Date.now();
  const seconds = () => ((Date.now() - started) / 1000).toFixed(1);
  const tokens = TOKENS_PER_ATTEMPT[(attempt - 1) % TOKENS_PER_ATTEMPT.length];
  const model = models[(attempt - 1) % models.length];

  try {
    const out = await callModel(prompt, tokens, attempt, {
      models,
      // Two models are in flight at once, so a stalled one releases its slot
      // early instead of holding the whole trip until the global deadline.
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
      throw new Error(`days ${from}-${to} returned ${count} of ${expectedDays} day(s)`);
    }

    console.log(
      `TRIP DAYS ${from}-${to} OK via ${out.model} after ${seconds()}s ` +
        `(${days.length} day(s), ${days.reduce((n, d) => n + d.items.length, 0)} items)`
    );
    return days;
  } catch (e) {
    state.lastError = e;

    // A slow model may still have written usable days before it was cut off.
    const salvaged = e.partial ? salvageDays(e.partial, from, to) : null;
    if (salvaged) {
      const items = salvaged.reduce((n, d) => n + d.items.length, 0);
      const best = state.fallback
        ? state.fallback.reduce((n, d) => n + d.items.length, 0)
        : -1;
      if (items > best) state.fallback = salvaged;
    }

    console.error(
      `TRIP ATTEMPT ${attempt}/${attempts} (${model}) days ${from}-${to} failed after ${seconds()}s:`,
      e.message
    );
    throw e;
  }
}

async function generateDayRange(a, base, from, to, offset = 0, deadlineAt = Infinity) {
  const prompt = buildPrompt(a, { from, to, base });
  const expectedDays = to - from + 1;
  const state = { fallback: null, lastError: null };

  // Days are planned one at a time, so they share the same order and no
  // rotation is needed; offset is kept for callers that want to shift it.
  const freeModels = offset
    ? DAY_MODELS.map((_, i) => DAY_MODELS[(i + offset) % DAY_MODELS.length])
    : DAY_MODELS;
  const paidNow = activePaid();
  const models = [...new Set([...paidNow, ...freeModels])];
  const attempts = Math.min(models.length, paidNow.length + ATTEMPTS);
  const modelOf = (attempt) => models[(attempt - 1) % models.length];

  const inflight = new Map();
  let nextAttempt = 1;

  const start = () => {
    const attempt = nextAttempt++;
    const running = runDayAttempt(prompt, from, to, attempt, expectedDays, state, models, attempts);
    running.catch(() => {}); // observed through the race below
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
        // A paid model is given longer before a second one joins the race,
        // since it rarely stalls.
        const stagger = [...inflight.keys()].every((n) => isPaid(modelOf(n)))
          ? PAID_RACE_STAGGER_MS
          : RACE_STAGGER_MS;
        const timer = setTimeout(() => resolve({ stagger: true }), stagger);
        timer.unref?.();
      }),
    ]);

    // The first usable day ends the wait.
    if (outcome.days) return outcome.days;

    if (outcome.attempt) inflight.delete(outcome.attempt);

    const canStartAnother =
      nextAttempt <= attempts &&
      inflight.size < MAX_PARALLEL_ATTEMPTS &&
      Date.now() + 5000 < deadlineAt &&
      !(outcome.error && outcome.error.retryable === false);

    if (canStartAnother) {
      // Free providers reject with a short-lived 429 while their pool is busy,
      // and the per-minute allowance needs a pause before the retry.
      if (outcome.error && !outcome.error.timeout) {
        // A used-up daily quota does not reset on a retry, but a request still in
        // flight may yet answer, so stop starting new ones instead of breaking.
        if (outcome.error.quotaExhausted) {
          nextAttempt = attempts + 1;
        } else if (!isPaid(modelOf(nextAttempt))) {
          // The shared per-minute allowance needs most of a minute to recover.
          await new Promise((r) => setTimeout(r, 20000));
        }
      }
      if (nextAttempt <= attempts) start();
    }
  }

  if (state.fallback) {
    console.log(
      `TRIP DAYS ${from}-${to} OK (salvaged from a partial answer, ` +
        `${state.fallback.reduce((n, d) => n + d.items.length, 0)} items)`
    );
    return state.fallback;
  }

  throw state.lastError || new Error(`could not plan days ${from}-${to}`);
}

async function generateTrip(answers) {
  const totalDays = answers.days || 3;
  const base = await chooseBase(answers);

  const ranges = [];
  for (let from = 1; from <= totalDays; from += CHUNK_DAYS) {
    ranges.push([from, Math.min(from + CHUNK_DAYS - 1, totalDays)]);
  }

  // One day at a time: the free pool is limited per minute across every user of
  // the provider, and a burst of parallel full-day requests only earns 429s.
  // Each day still races two models, so a single stalled one cannot block it.
  // Each day gets its own slice of the time budget, so one stubborn day cannot
  // eat the minutes the other days need.
  const perDayMs = Math.max(85000, Math.floor(TRIP_DEADLINE_MS / ranges.length) - 15000);
  const tripDeadlineAt = Date.now() + TRIP_DEADLINE_MS;
  const planDays = async () => {
    // Paid models have no shared per-minute limit, so every day is planned at
    // once and the whole trip takes about as long as its slowest day.
    if (activePaid().length) {
      return Promise.all(
        ranges.map(([from, to]) => generateDayRange(answers, base, from, to, 0, tripDeadlineAt))
      );
    }
    const planned = [];
    for (let i = 0; i < ranges.length; i++) {
      const [from, to] = ranges[i];
      const deadlineAt = Date.now() + perDayMs * (ranges.length - i);
      planned.push(await generateDayRange(answers, base, from, to, 0, deadlineAt));
    }
    return planned;
  };
  const allDays = planDays();
  // Never let a single hung request hold the screen for minutes.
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
  allDays.catch(() => {}); // the deadline may win the race; do not leak a rejection

  let batches;
  try {
    batches = await Promise.race([allDays, deadline]);
  } catch (e) {
    if (e.quotaExhausted) {
      throw new Error(
        "The AI model's free daily quota is used up. Try again after the daily reset " +
          "(around midnight UTC), or add credits at openrouter.ai/settings/credits."
      );
    }
    if (e.timeout) {
      throw new Error("The AI model was too slow to answer. Please try generating again.");
    }
    throw e;
  }

  const days = batches
    .flat()
    .sort((x, y) => (Number(x.day) || 0) - (Number(y.day) || 0))
    .slice(0, totalDays);

  if (!days.length) throw new Error("Invalid trip format");

  const letters = ["S", "M", "T", "W", "T", "F", "S"];
  const start = answers.checkIn ? new Date(answers.checkIn + "T00:00:00") : new Date();

  // Towns in the plan: the home base city plus any day-trip towns the model named.
  const baseCity = (base || "").split(" - hotel area")[0].split(",")[0].trim();
  const towns = [];
  [baseCity, ...days.map((d) => d.town)].forEach((name) => {
    const clean = typeof name === "string" ? name.trim() : "";
    if (clean && !towns.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      towns.push(clean);
    }
  });

  const trip = {
    title: base
      ? `${totalDays} days in ${base.split(" - hotel area")[0]}`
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

  return trip;
}

// ----------------------------------------------------------------
// TRIP CHAT: answer questions about a plan, or rewrite it on request.
// ----------------------------------------------------------------

const ASK_TOKENS = 900;
const ASK_WORDS = 90;
const EDIT_TOKENS = [8000, 8000, 12000];
const CHAT_ATTEMPTS = 3;
// Answers are short, so a silent model can be dropped quickly instead of
// holding the traveler for the 25s/100s used by trip generation.
const CHAT_IDLE_TIMEOUT_MS = 12000;
const CHAT_HARD_TIMEOUT_MS = 45000;
const EDIT_IDLE_TIMEOUT_MS = 20000;
const EDIT_HARD_TIMEOUT_MS = 90000;

function compactTrip(trip) {
  return {
    title: trip?.title || "",
    destination: trip?.destination || "",
    days: (Array.isArray(trip?.days) ? trip.days : []).map((d) => ({
      id: d.id,
      date: d.date,
      weekday: d.weekday,
      items: (Array.isArray(d.items) ? d.items : []).map((it) => ({
        time: it.time,
        title: it.title,
        description: it.description,
        lat: it.lat,
        lng: it.lng,
      })),
    })),
  };
}

function historyLines(history) {
  if (!Array.isArray(history) || !history.length) return "";
  return history
    .slice(-6)
    .map((m) => `${m.sender === "user" ? "Traveler" : "Loki"}: ${String(m.text).slice(0, 400)}`)
    .join("\n");
}

// The plan Loki answers from. The descriptions hold the restaurant names,
// dishes, prices and travel minutes, so they are kept (trimmed); coordinates
// are dropped because nobody asks for them.
const DESCRIPTION_CHARS = 220;

// "07:30 PM" -> minutes after midnight (1170); null when it is not a time.
function minutesOf(time) {
  const m = /^\s*(\d{1,2})[:.](\d{2})\s*([AaPp])?\.?[Mm]?\.?\s*$/.exec(String(time || ""));
  if (!m) return null;
  let hours = Number(m[1]) % 24;
  const minutes = Number(m[2]);
  const half = m[3] ? m[3].toLowerCase() : "";
  if (half === "p" && hours < 12) hours += 12;
  if (half === "a" && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

// The plan is shown to Loki on a 24-hour clock, so he can compare it with the
// time right now without AM/PM mistakes.
function clock24(time) {
  const total = minutesOf(time);
  if (total === null) return String(time || "");
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function dayDetail(d) {
  {
    const items = (Array.isArray(d.items) ? d.items : []).map((it) => {
      const about = String(it.description || "").replace(/\s+/g, " ").trim();
      const short =
        about.length > DESCRIPTION_CHARS ? `${about.slice(0, DESCRIPTION_CHARS)}...` : about;
      return `  ${clock24(it.time)} ${it.title}${short ? ` - ${short}` : ""}`;
    });
    const town = d.town ? ` in ${d.town}` : "";
    return `Day ${d.id} (${d.date} ${d.weekday})${town}:\n${items.join("\n")}`;
  }
}

function planDetail(trip) {
  const days = (Array.isArray(trip?.days) ? trip.days : []).map(dayDetail);
  return `${trip?.title || "Trip"} - ${trip?.destination || ""}\n${days.join("\n")}`;
}

// The trip day that is "today" on the traveler's clock, or 0 outside the trip.
function todayIndex(trip, now) {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(String(now || ""));
  const checkIn = trip?.answers?.checkIn;
  const total = Array.isArray(trip?.days) ? trip.days.length : 0;
  if (!match || !checkIn || !/^\d{4}-\d{2}-\d{2}$/.test(checkIn) || !total) return 0;
  const day =
    Math.round((Date.parse(`${match[1]}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000) + 1;
  return day >= 1 && day <= total ? day : 0;
}

// The traveler's own answers (budget, who is travelling, what to avoid) help
// Loki tailor suggestions that are not in the plan.
function travelerLines(trip) {
  const a = trip?.answers;
  if (!a || typeof a !== "object") return "";
  return profileLines(a);
}

// Where the traveler is in the trip right now, from the phone's local clock,
// so "what's next?" and "what are we doing tomorrow?" get a real answer.
function nowLine(trip, now) {
  const match = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(String(now || ""));
  if (!match) return "";
  const [, date, time] = match;
  const weekday = new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    timeZone: "UTC",
  });
  let line = `Right now it is ${weekday} ${date}, ${time} local time.`;

  const checkIn = trip?.answers?.checkIn;
  const total = Array.isArray(trip?.days) ? trip.days.length : 0;
  if (checkIn && /^\d{4}-\d{2}-\d{2}$/.test(checkIn) && total) {
    const day = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000) + 1;
    if (day < 1) line += ` The trip starts in ${1 - day} day(s), on ${checkIn} (day 1).`;
    else if (day > total) line += " The trip is already over.";
    else {
      line += ` That is day ${day} of the ${total}-day trip ("today" = day ${day}, "tomorrow" = day ${day + 1}).`;
      line += currentAndNext(trip.days[day - 1], minutesOf(time));
    }
  }
  return line;
}

// What the traveler should be doing at this minute and what comes after it,
// worked out here because models misread the clock surprisingly often.
function currentAndNext(day, nowMinutes) {
  const items = (Array.isArray(day?.items) ? day.items : [])
    .map((it) => ({ at: minutesOf(it.time), it }))
    .filter((x) => x.at !== null);
  if (!items.length || nowMinutes === null) return "";

  const describe = ({ it }) => `${clock24(it.time)} ${it.title}`;
  let current = null;
  let next = null;
  for (const x of items) {
    if (x.at <= nowMinutes) current = x;
    else {
      next = x;
      break;
    }
  }

  const parts = [];
  if (current) parts.push(`According to the plan the traveler is now at or just finished: ${describe(current)}.`);
  if (next) {
    const wait = next.at - nowMinutes;
    parts.push(`Next in the plan: ${describe(next)} (in ${wait} minutes).`);
  } else parts.push("Nothing else is planned today after this.");
  return ` ${parts.join(" ")}`;
}

// Weather is only relevant to some questions. Putting it in every prompt made
// Loki recap the forecast before answering everything, so it is added only when
// the traveler asks about weather, clothing or packing.
const WEATHER_QUESTION =
  /\b(weather|forecast|rain|rainy|raining|snow|snowing|sunny|cloudy|overcast|temperature|degrees|warm|cold|chilly|freezing|wind|windy|humid|heat|heatwave|wear|wearing|jacket|coat|umbrella|pack|packing|dress|layers)\b/i;
// Cyrillic letters are not "word" characters for \b, so Bulgarian stems are
// matched on their own.
const WEATHER_QUESTION_BG =
  /(времето|прогноз|дъжд|вали|валеж|сняг|слънч|облач|температур|градус|топло|горещ|жега|студ|хладно|вятър|ветр|влажн|облека|облича|обуя|обувки|яке|палто|чадър|багаж|опаков|какво да взем)/i;

function wantsWeather(question) {
  const text = String(question || "");
  return WEATHER_QUESTION.test(text) || WEATHER_QUESTION_BG.test(text);
}

const VOICE_WORDS = 45;

// The question's own alphabet decides the reply language; leaving it to the
// model sometimes produced English answers to Bulgarian questions.
function replyLanguage(question) {
  if (/[\u0400-\u04FF]/.test(String(question || ""))) {
    return "The question is in Bulgarian, so the whole answer must be in natural, everyday Bulgarian.";
  }
  return "Reply in the language the question is written in (English if unsure).";
}

// Written answers are read on screen; spoken ones are turned into speech, so
// they are shorter and phrased the way a person would say them.
function styleRules(voice) {
  if (voice) {
    return `HOW TO ANSWER (this reply is read out loud by a voice):
- Talk like a friendly local friend on the phone: warm, relaxed, natural. Use short spoken sentences and contractions.
- At most ${VOICE_WORDS} words, usually 1-3 sentences. Give the answer in the first sentence; add one useful detail only if it helps.
- Plain words only: no lists, no markdown, no emoji, no brackets, no slashes, no abbreviations like "min", "approx" or "e.g.".
- Say times the way people say them, never as digits. English: 16:00 "at four in the afternoon", 12:30 "at half past twelve", 14:50 "at ten to three". Bulgarian: 16:00 "в четири следобед", 12:30 "в дванайсет и половина", 14:50 "в три без десет", 07:15 "в седем и петнайсет сутринта", 19:30 "в седем и половина вечерта". Never say "нула нула" and never give the same time twice in different forms.
- Say prices and distances in words a speaker would use: "about fifteen euros", "a ten-minute walk".
- Do not start with "Sure", "Great question" or by repeating the question, and do not end with an offer to help further.`;
  }
  return `HOW TO ANSWER (this reply is shown in a chat):
- Friendly and natural, like a helpful local friend. Under ${ASK_WORDS} words, plain text: no JSON, no markdown, no lists.
- Give the answer first, then at most one or two useful details (name, time, price, travel minutes).
- Do not start with "Sure", "Great question" or by repeating the question.`;
}

function askPrompt(trip, question, history, weather, { voice = false, now = "" } = {}) {
  const conversation = historyLines(history);
  const profile = travelerLines(trip);
  const when = nowLine(trip, now);
  const today = todayIndex(trip, now);

  // Everything that stays the same for one trip comes first, so providers with
  // prompt caching (DeepSeek, OpenAI) bill repeat questions mostly as cache hits.
  return `You are Loki, the traveler's personal trip guide.

ACCURACY (most important):
- Answer from the plan below. Name the exact place, day and time from the plan whenever they answer the question, and never invent a booking, time or place that the plan does not have.
- If the plan does not contain the answer, say so briefly and give one short, practical suggestion that fits the traveler's budget and interests; make clear it is a suggestion, not part of the plan.
- Understand the question even if it was transcribed from speech with small mistakes.
- Work out the answer before you write, then write it once. Never correct yourself mid-answer, never write "actually" or "...", and never repeat a name twice in a row.
- Answer only what is asked right now. Do not recap earlier answers, and do not mention the weather unless the question is about it.
${profile ? `\nTRAVELER:\n${profile}\n` : ""}
FULL PLAN (times on a 24-hour clock):
${planDetail(trip)}

LANGUAGE:
- ${replyLanguage(question)}
- Write every word in one alphabet; never mix Latin and Cyrillic letters inside one word.${/[\u0400-\u04FF]/.test(question) ? " In a Bulgarian answer, write place names in Cyrillic the way a Bulgarian would say them (Малвароса, Сиутат Веля), so they are pronounced correctly." : ""}

${styleRules(voice)}
${when ? `\nNOW:\n${when}\n` : ""}${today ? `\nTODAY'S PLAN (questions about "today", "now", "next" or "this evening" are about this day only):\n${dayDetail(trip.days[today - 1])}\n` : ""}${weather ? `\n${weather}\nThe question is about weather or clothing: answer from this live weather and never say you have no access to weather data.\n` : ""}${conversation ? `\nCONVERSATION SO FAR:\n${conversation}\n` : ""}
QUESTION:
${question}

(${replyLanguage(question)} ${voice ? `Spoken style, at most ${VOICE_WORDS} words.` : `At most ${ASK_WORDS} words.`})`;
}

const FREE_CHAT_POOL = CHAT_MODELS.length ? CHAT_MODELS : TRIP_MODEL_POOL;

// Paid models answer first (a question costs a fraction of a cent), and the
// free pool takes over if they fail or today's spending cap is reached.
function chatPool() {
  const paid = PAID_CHAT_MODELS.length ? PAID_CHAT_MODELS : PAID_MODELS;
  return [...new Set([...activePaid(paid), ...FREE_CHAT_POOL])];
}

async function askLoki({ trip, message, history = [], onDelta, voice = false, now = "" }) {
  // Live weather makes "what will the weather be, what should I wear" answerable;
  // it is cached per destination and only fetched for questions that need it.
  const weather = wantsWeather(message) ? await weatherForTrip(trip, todayIndex(trip, now)) : "";
  const prompt = askPrompt(trip, message, history, weather, { voice, now });
  // Answers are plain text (and spoken in voice mode), so markdown emphasis or
  // headings that slip through are dropped before they reach the app.
  const plain = (text) => String(text || "").replace(/[*#_`]+/g, "");
  const onPlainDelta = onDelta ? (chunk) => {
    const clean = plain(chunk);
    if (clean) onDelta(clean);
  } : undefined;
  let lastError;
  const pool = chatPool();
  const tries = Math.min(pool.length, CHAT_ATTEMPTS + (pool.length - FREE_CHAT_POOL.length));

  for (let attempt = 1; attempt <= tries; attempt++) {
    const model = pool[(attempt - 1) % pool.length];

    try {
      const out = await callModel(prompt, ASK_TOKENS, attempt, {
        models: pool,
        json: false,
        // Hidden reasoning is what made short answers take 10-15s; without it
        // the same free models answer in 1-3s.
        // Tested: even "low" reasoning made spoken answers 3-5s slower and no
        // more accurate than the precomputed "now / next" facts in the prompt.
        reasoning: { enabled: false },
        idleMs: CHAT_IDLE_TIMEOUT_MS,
        hardMs: CHAT_HARD_TIMEOUT_MS,
        onDelta: onPlainDelta,
      });

      const answer = plain(out.content).trim();
      if (!answer) throw new Error("the assistant returned no answer");
      return { answer };
    } catch (e) {
      lastError = e;
      console.error(`LOKI ASK ATTEMPT ${attempt}/${tries} via ${model} failed:`, e.message);
      // The model already wrote part of an answer, so keep that instead of
      // throwing it away and making the traveler wait for another model.
      if (e.partial && plain(e.partial).trim()) return { answer: plain(e.partial).trim() };
      if (e.quotaExhausted) break;
      // No sleep here on purpose: free models answer 429 often, and a next-model
      // retry should cost a few hundred milliseconds, not 2.5-5 seconds.
    }
  }

  if (lastError?.quotaExhausted) {
    throw new Error(
      "The AI model's free daily quota is used up. Try again after the daily reset " +
        "(around midnight UTC), or add credits at openrouter.ai/settings/credits."
    );
  }
  if (lastError?.timeout) {
    throw new Error("Loki was too slow to answer. Please ask again.");
  }
  throw lastError;
}

// The model only sends back the days whose schedule changes; everything else is
// kept exactly as the traveler had it. Rewriting a whole 13-day plan was both
// very slow and easy for a free model to truncate, which is why edits failed.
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

  return {
    ...original,
    days: original.days.map((d) => rewritten.get(Number(d.id)) || d),
  };
}

async function chatAboutTrip({ trip, message, mode = "ask", history = [], now = "" }) {
  if (!trip?.days?.length) throw new Error("There is no trip to talk about yet");
  if (!message || !String(message).trim()) throw new Error("The message is empty");

  const question = String(message).trim();
  const editing = mode === "edit";

  // Questions never rewrite the plan, so they take the fast path: a compact
  // plan, a short plain-text answer and the quick model pool.
  if (!editing) return askLoki({ trip, message: question, history, now });

  const plan = JSON.stringify(compactTrip(trip));

  const prompt = `You are Loki, updating an existing trip plan. Apply the traveler's requested change.

Return ONLY the days whose schedule actually changes. Every other day stays exactly as it is and must not be returned.

CURRENT TRIP (JSON):
${plan}

REQUESTED CHANGE:
${question}

RULES:
- Return each changed day complete, with 11-14 items from waking up to going to bed: breakfast, travel steps, lunch, rest, dinner and bed.
- Use the same day id as in the plan. Never invent a day id, and never change a day's date or weekday.
- Change only what the request asks about; keep the untouched parts of that day where possible.
- If an item is added, removed or replaced, fix the times of the following items so the day stays chronological and does not overlap.
- Use real, existing places with real coordinates. Never contradict the traveler's fixed bookings or destinations.
- If the change concerns the whole trip (for example shifting every day), return every day.

Respond ONLY with a raw JSON object, no markdown:
{"answer":"one short sentence about what you changed","days":[{"id":3,"items":[{"time":"07:30 AM","title":"string","description":"string","lat":0,"lng":0}]}]}`;

  let lastError;
  const pool = chatPool();
  const tries = Math.min(pool.length, CHAT_ATTEMPTS + (pool.length - FREE_CHAT_POOL.length));

  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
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
    } catch (e) {
      lastError = e;
      console.error(`TRIP EDIT ATTEMPT ${attempt}/${tries} failed:`, e.message);
      if (e.retryable === false || e.quotaExhausted) break;
    }
  }

  if (lastError?.quotaExhausted) {
    throw new Error(
      "The AI model's free daily quota is used up. Try again after the daily reset " +
        "(around midnight UTC), or add credits at openrouter.ai/settings/credits."
    );
  }
  if (lastError?.timeout) {
    throw new Error("The edit took too long. Ask for a smaller change and try again.");
  }
  throw lastError;
}

function chatAboutTripStream({ trip, message, history = [], onDelta, voice = false, now = "" }) {
  if (!trip?.days?.length) {
    return Promise.reject(new Error("There is no trip to talk about yet"));
  }
  if (!message || !String(message).trim()) {
    return Promise.reject(new Error("The message is empty"));
  }

  return askLoki({ trip, message: String(message).trim(), history, onDelta, voice, now });
}

// ----------------------------------------------------------------
// TOUR GUIDE: short spoken pieces written from facts the guide service found.
// ----------------------------------------------------------------

async function writeGuideText(prompt, maxTokens = 400) {
  const paid = PAID_GUIDE_MODELS.length ? PAID_GUIDE_MODELS : PAID_CHAT_MODELS;
  const pool = [...new Set([...activePaid(paid), ...FREE_CHAT_POOL])];
  const tries = Math.min(pool.length, CHAT_ATTEMPTS + (pool.length - FREE_CHAT_POOL.length));
  let lastError;

  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const out = await callModel(prompt, maxTokens, attempt, {
        models: pool,
        json: false,
        reasoning: { enabled: false },
        idleMs: CHAT_IDLE_TIMEOUT_MS,
        hardMs: 30000,
      });
      const text = String(out.content || "").replace(/[*#_`]+/g, "").replace(/\s+/g, " ").trim();
      if (!text) throw new Error("the guide wrote nothing");
      return text;
    } catch (e) {
      lastError = e;
      console.error(`GUIDE ATTEMPT ${attempt}/${tries} failed:`, e.message);
      if (e.quotaExhausted) break;
    }
  }
  throw lastError;
}

module.exports = {
  generateTrip,
  buildPrompt,
  chatAboutTrip,
  chatAboutTripStream,
  writeGuideText,
};
