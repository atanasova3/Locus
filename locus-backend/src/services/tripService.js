const MODEL = process.env.LLM_MODEL;
const PREFERRED_MODELS = (process.env.LLM_MODEL_PREFERRED || "")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);

// One day per request: a detailed day is 11-14 described items and two days in
// one answer get cut off (finish_reason=length) even at 24k tokens. Free models
// cost no credits, only the daily free-request allowance, so parallel single
// days are the reliable way.
const CHUNK_DAYS = 1;
const TOKENS_PER_ATTEMPT = [16000, 16000, 24000, 32000];
const ATTEMPTS = TOKENS_PER_ATTEMPT.length;
const IDLE_TIMEOUT_MS = 25000;
const ATTEMPT_TIMEOUT_MS = 100000;
const TRIP_DEADLINE_MS = 240000;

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

// The configured LLM_MODEL may be an auto-router (openrouter/free) that picks
// an unpredictable, often hanging model, so it is only used when no preferred
// model is configured. Preferred models are retried in turn instead.
const ATTEMPT_MODELS = (() => {
  const pool = PREFERRED_MODELS.length ? PREFERRED_MODELS : [MODEL].filter(Boolean);
  return Array.from({ length: ATTEMPTS }, (_, i) => pool[i % pool.length]);
})();

function modelForAttempt(attempt) {
  return ATTEMPT_MODELS[Math.min(attempt - 1, ATTEMPT_MODELS.length - 1)];
}

async function callModel(prompt, maxTokens, attempt = 1) {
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
    }, IDLE_TIMEOUT_MS);
  };
  const hardTimer = setTimeout(() => {
    timedOut = timedOut || "slow";
    controller.abort();
  }, ATTEMPT_TIMEOUT_MS);
  hardTimer.unref?.();

  const timeoutError = () => {
    const error = new Error(
      timedOut === "idle"
        ? `${modelForAttempt(attempt)} stopped responding for ${Math.round(
            IDLE_TIMEOUT_MS / 1000
          )}s`
        : `${modelForAttempt(attempt)} took longer than ${Math.round(ATTEMPT_TIMEOUT_MS / 1000)}s`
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
        model: modelForAttempt(attempt),
        messages: [{ role: "user", content: prompt }],
        max_tokens: maxTokens,
        temperature: 0.2,
        // Reasoning models otherwise spend the whole output budget thinking and
        // the JSON answer gets cut off (finish_reason=length) before the day is written.
        reasoning: { effort: "low" },
        response_format: { type: "json_object" },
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
      error.modelUnavailable =
        !error.quotaExhausted &&
        (res.status === 404 ||
          /model is unavailable|not available for free|no endpoints found|use this slug instead/i.test(
            text
          ));
      error.retryable =
        !error.quotaExhausted &&
        (error.modelUnavailable || res.status === 408 || res.status === 429 || res.status >= 500);
      throw error;
    }

    const type = res.headers.get("content-type") || "";

    // Some providers ignore stream:true and answer with a single JSON body.
    if (!type.includes("text/event-stream")) {
      armIdle();
      const data = await res.json();
      const choice = data.choices?.[0];
      content = choice?.message?.content || "";
      return {
        content,
        finishReason: choice?.finish_reason,
        model: data.model,
        usage: data.usage,
      };
    }

    let finishReason = null;
    let model = modelForAttempt(attempt);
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
        if (choice?.delta?.content) content += choice.delta.content;
        if (choice?.finish_reason) finishReason = choice.finish_reason;
      }
    }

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

  let lastError;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const out = await callModel(prompt, 4000, attempt);
      if (out.finishReason === "length") throw new Error("base lookup was cut off");
      const json = extractJson(out.content);
      if (!json.base) throw new Error("base lookup returned no base");
      return [json.base, json.hotelArea].filter(Boolean).join(" - hotel area: ");
    } catch (e) {
      lastError = e;
      console.error(`BASE LOOKUP ATTEMPT ${attempt}/2 failed:`, e.message);
      if (e.quotaExhausted) break;
      await new Promise((r) => setTimeout(r, 2500 * attempt));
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

async function generateDayRange(a, base, from, to) {
  const prompt = buildPrompt(a, { from, to, base });
  const expectedDays = to - from + 1;
  let lastError;
  // A cut-off answer is only a fallback: a retry may still return a full day.
  let fallback = null;

  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const out = await callModel(prompt, TOKENS_PER_ATTEMPT[attempt - 1], attempt);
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
        `TRIP DAYS ${from}-${to} OK via ${out.model} (${days.length} day(s), ` +
          `${days.reduce((n, d) => n + d.items.length, 0)} items)`
      );
      return days;
    } catch (e) {
      lastError = e;

      // A slow model may still have written usable days before it was cut off.
      const salvaged = e.partial ? salvageDays(e.partial, from, to) : null;
      if (salvaged) {
        const items = salvaged.reduce((n, d) => n + d.items.length, 0);
        const best = fallback ? fallback.reduce((n, d) => n + d.items.length, 0) : -1;
        if (items > best) fallback = salvaged;
      }

      console.error(`TRIP ATTEMPT ${attempt}/${ATTEMPTS} days ${from}-${to} failed:`, e.message);
      if (e.retryable === false) break;
      if (attempt < ATTEMPTS) {
        // Free providers reject with a short-lived 429 while their pool is busy.
        await new Promise((r) => setTimeout(r, e.timeout ? 1000 : 3000 * attempt));
      }
    }
  }

  if (fallback) {
    console.log(
      `TRIP DAYS ${from}-${to} OK (salvaged from a partial answer, ` +
        `${fallback.reduce((n, d) => n + d.items.length, 0)} items)`
    );
    return fallback;
  }

  throw lastError;
}

async function generateTrip(answers) {
  const totalDays = answers.days || 3;
  const base = await chooseBase(answers);

  const ranges = [];
  for (let from = 1; from <= totalDays; from += CHUNK_DAYS) {
    ranges.push([from, Math.min(from + CHUNK_DAYS - 1, totalDays)]);
  }

  const allDays = Promise.all(
    ranges.map(([from, to]) => generateDayRange(answers, base, from, to))
  );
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

const ASK_TOKENS = [3000, 6000];
const EDIT_TOKENS = [20000, 32000, 32000];
const CHAT_ATTEMPTS = 3;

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

function normalizeEditedTrip(json, original) {
  const days = Array.isArray(json?.days)
    ? json.days.filter((d) => Array.isArray(d.items) && d.items.length > 0)
    : [];
  if (!original?.days?.length || days.length !== original.days.length) return null;

  return {
    title:
      typeof json.title === "string" && json.title.trim()
        ? json.title.trim()
        : original.title,
    destination: json.destination || original.destination,
    days: days.map((d, i) => {
      const source = original.days[i];
      return {
        ...source,
        id: source.id,
        day: source.day,
        date: source.date,
        weekday: source.weekday,
        items: d.items.map((it) => ({
          ...it,
          time: it.time || "",
          title: it.title || "",
          description: it.description || "",
        })),
      };
    }),
  };
}

async function chatAboutTrip({ trip, message, mode = "ask", history = [] }) {
  if (!trip?.days?.length) throw new Error("There is no trip to talk about yet");
  if (!message || !String(message).trim()) throw new Error("The message is empty");

  const question = String(message).trim();
  const plan = JSON.stringify(compactTrip(trip));
  const conversation = historyLines(history);
  const editing = mode === "edit";

  const prompt = editing
    ? `You are updating an existing trip plan. Apply the traveler's requested change and return the COMPLETE updated plan.\n\nCURRENT TRIP (JSON):\n${plan}\n\nREQUESTED CHANGE:\n${question}\n\nRULES:\n- Keep exactly ${trip.days.length} days, with the same day id, date and weekday for each day.\n- Keep the rest of the itinerary: only change what the request asks about.\n- Keep 11-14 items per day, from waking up to going to bed, including breakfast, travel steps, lunch, rest, dinner and bed.\n- If an activity, meal or place is replaced or added, recalculate the times of the following items so the day stays chronological, realistic and non-overlapping, and correct the travel minutes mentioned in descriptions.\n- Use real, existing places with real coordinates. Never contradict the traveler's fixed bookings, dates or destinations.\n- Descriptions stay specific and useful (1-3 sentences).\n\nRespond ONLY with a raw JSON object, no markdown, in exactly this shape:\n{"title":"string","destination":"string","days":[{"id":1,"date":"14","weekday":"M","items":[{"time":"07:30 AM","title":"string","description":"string","lat":0,"lng":0}]}]}`
    : `You are Loki, the traveler's trip assistant. Answer the question using the itinerary below. Be concrete: cite the day, time and place from the plan whenever possible. If the plan does not contain the answer, say so and give a short practical suggestion instead.\n\nTRIP (JSON):\n${plan}\n${conversation ? `\nCONVERSATION SO FAR:\n${conversation}\n` : ""}\nQUESTION:\n${question}\n\nRespond ONLY with a raw JSON object, no markdown: {"answer":"your answer in the traveler's language, max 120 words"}`;

  const tokens = editing ? EDIT_TOKENS : ASK_TOKENS;
  let lastError;

  for (let attempt = 1; attempt <= CHAT_ATTEMPTS; attempt++) {
    try {
      const out = await callModel(prompt, tokens[Math.min(attempt - 1, tokens.length - 1)], attempt);
      if (out.finishReason === "length") {
        throw new Error("the answer was cut off");
      }

      const json = extractJson(out.content);

      if (!editing) {
        if (!json.answer || typeof json.answer !== "string") {
          throw new Error("the assistant returned no answer");
        }
        return { answer: json.answer.trim() };
      }

      const updated = normalizeEditedTrip(json, trip);
      if (!updated) throw new Error("the updated plan came back incomplete");

      console.log(
        `TRIP EDIT OK via ${out.model} (${updated.days.length} day(s), ` +
          `${updated.days.reduce((n, d) => n + d.items.length, 0)} items)`
      );
      return {
        answer: "Done - I updated your plan. Open the timeline to see the new schedule.",
        trip: updated,
      };
    } catch (e) {
      lastError = e;
      console.error(`TRIP CHAT ATTEMPT ${attempt}/${CHAT_ATTEMPTS} failed:`, e.message);
      if (e.retryable === false || e.quotaExhausted) break;
      if (attempt < CHAT_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, e.timeout ? 1000 : 2500 * attempt));
      }
    }
  }

  if (lastError?.quotaExhausted) {
    throw new Error(
      "The AI model's free daily quota is used up. Try again after the daily reset " +
        "(around midnight UTC), or add credits at openrouter.ai/settings/credits."
    );
  }
  if (lastError?.timeout) {
    throw new Error("The AI model was too slow to answer. Please try again.");
  }
  throw lastError;
}

module.exports = { generateTrip, buildPrompt, chatAboutTrip };
