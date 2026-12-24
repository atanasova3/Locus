const { profileLines } = require("./tripPrompt");
const { minutesOf, clock24, tripDayNumber } = require("../utils/time");

const ASK_WORDS = 90;
const VOICE_WORDS = 45;
const DESCRIPTION_CHARS = 220;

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

function dayDetail(d) {
  const items = (Array.isArray(d.items) ? d.items : []).map((it) => {
    const about = String(it.description || "")
      .replace(/\s+/g, " ")
      .trim();
    const short =
      about.length > DESCRIPTION_CHARS ? `${about.slice(0, DESCRIPTION_CHARS)}...` : about;
    return `  ${clock24(it.time)} ${it.title}${short ? ` - ${short}` : ""}`;
  });
  const town = d.town ? ` in ${d.town}` : "";
  return `Day ${d.id} (${d.date} ${d.weekday})${town}:\n${items.join("\n")}`;
}

function planDetail(trip) {
  const days = (Array.isArray(trip?.days) ? trip.days : []).map(dayDetail);
  return `${trip?.title || "Trip"} - ${trip?.destination || ""}\n${days.join("\n")}`;
}

function todayIndex(trip, now) {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(String(now || ""));
  const total = Array.isArray(trip?.days) ? trip.days.length : 0;
  const day = match && total ? tripDayNumber(trip?.answers?.checkIn, match[1]) : null;
  return day && day >= 1 && day <= total ? day : 0;
}

function travelerLines(trip) {
  const a = trip?.answers;
  if (!a || typeof a !== "object") return "";
  return profileLines(a);
}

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
  const day = total ? tripDayNumber(checkIn, date) : null;
  if (day !== null) {
    if (day < 1) line += ` The trip starts in ${1 - day} day(s), on ${checkIn} (day 1).`;
    else if (day > total) line += " The trip is already over.";
    else {
      line += ` That is day ${day} of the ${total}-day trip ("today" = day ${day}, "tomorrow" = day ${day + 1}).`;
      line += currentAndNext(trip.days[day - 1], minutesOf(time));
    }
  }
  return line;
}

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
  if (current)
    parts.push(
      `According to the plan the traveler is now at or just finished: ${describe(current)}.`
    );
  if (next) {
    const wait = next.at - nowMinutes;
    parts.push(`Next in the plan: ${describe(next)} (in ${wait} minutes).`);
  } else parts.push("Nothing else is planned today after this.");
  return ` ${parts.join(" ")}`;
}

const WEATHER_QUESTION =
  /\b(weather|forecast|rain|rainy|raining|snow|snowing|sunny|cloudy|overcast|temperature|degrees|warm|cold|chilly|freezing|wind|windy|humid|heat|heatwave|wear|wearing|jacket|coat|umbrella|pack|packing|dress|layers)\b/i;
const WEATHER_QUESTION_BG =
  /(времето|прогноз|дъжд|вали|валеж|сняг|слънч|облач|температур|градус|топло|горещ|жега|студ|хладно|вятър|ветр|влажн|облека|облича|обуя|обувки|яке|палто|чадър|багаж|опаков|какво да взем)/i;

function wantsWeather(question) {
  const text = String(question || "");
  return WEATHER_QUESTION.test(text) || WEATHER_QUESTION_BG.test(text);
}

function replyLanguage(question) {
  if (/[\u0400-\u04FF]/.test(String(question || ""))) {
    return "The question is in Bulgarian, so the whole answer must be in natural, everyday Bulgarian.";
  }
  return "Reply in the language the question is written in (English if unsure).";
}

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

function editPrompt(trip, question) {
  const plan = JSON.stringify(compactTrip(trip));
  return `You are Loki, updating an existing trip plan. Apply the traveler's requested change.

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
}

module.exports = {
  askPrompt,
  editPrompt,
  todayIndex,
  wantsWeather,
  dayDetail,
  planDetail,
  nowLine,
};
