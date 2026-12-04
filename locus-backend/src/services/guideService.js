const fs = require("fs");
const os = require("os");
const path = require("path");
const { writeGuideText } = require("./tripService");

// ==================================================
// THE TOUR GUIDE: what is around the traveler, and the story of each stop.
// Facts come from Wikipedia (free, no key, real coordinates); the AI only
// retells them the way a guide would, and every story is cached so the same
// place is never paid for twice.
//
// Wikipedia allows anonymous apps only a few requests a minute, so the guide
// asks for the list of notable places around an area once (one request gives
// up to 500 with their coordinates), keeps it on disk, and does all matching
// locally. Article text is fetched only when a story is about to be told.
// ==================================================

const WIKI_API = "https://en.wikipedia.org/w/api.php";
// Wikipedia asks API clients to identify themselves with a User-Agent.
const USER_AGENT = "Locus-travel-guide/1.0 (educational project)";

const DAY_MS = 24 * 60 * 60 * 1000;
const AREA_TTL_MS = 7 * DAY_MS;
// Stories stay the same for a week, so their audio is reused too.
const STORY_TTL_MS = 7 * DAY_MS;
const MAX_CACHE = 500;
// Areas are squares of about 1 km; each is indexed with the places within 3 km.
const AREA_STEP = 0.01;
const AREA_RADIUS_M = 3000;

const CACHE_FILE = path.join(os.tmpdir(), "locus-guide-cache.json");

const areaCache = new Map(); // "39.47,-0.38" -> [{ id, title, lat, lng }]
const textCache = new Map(); // pageid -> { description, extract }
const storyCache = new Map();

function remember(cache, key, value) {
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
  cache.set(key, { at: Date.now(), value });
  return value;
}

function recall(cache, key, ttl) {
  const hit = cache.get(key);
  return hit && Date.now() - hit.at < ttl ? hit.value : undefined;
}

// The area lists and article texts survive a server restart, so the free
// Wikipedia allowance is spent once per city, not once per run.
function loadDiskCache() {
  try {
    const saved = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
    for (const [k, v] of saved.areas || []) areaCache.set(k, v);
    for (const [k, v] of saved.texts || []) textCache.set(Number(k), v);
    for (const [k, v] of saved.stories || []) storyCache.set(k, v);
  } catch (e) {
    // No cache yet.
  }
}

let saveTimer = null;
function saveDiskCache() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const data = JSON.stringify({
      areas: [...areaCache.entries()],
      texts: [...textCache.entries()],
      stories: [...storyCache.entries()],
    });
    fs.promises.writeFile(CACHE_FILE, data).catch(() => {});
  }, 2000);
  saveTimer.unref?.();
}

loadDiskCache();

// Wikipedia allows anonymous apps about one request a second. Requests are
// therefore sent one at a time with a gap, and a 429 is answered by waiting
// the time Wikipedia asks for (retry-after) and trying once more.
const WIKI_GAP_MS = 1100;
let wikiQueue = Promise.resolve();
let wikiPausedUntil = 0;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

function wiki(params) {
  const run = wikiQueue.then(async () => {
    for (let attempt = 1; attempt <= 2; attempt++) {
      const wait = wikiPausedUntil - Date.now();
      if (wait > 0) await pause(wait);
      const result = await wikiRequest(params);
      wikiPausedUntil = Date.now() + WIKI_GAP_MS;
      if (result?.retryAfterMs) {
        wikiPausedUntil = Date.now() + result.retryAfterMs;
        continue;
      }
      return result;
    }
    return null;
  });
  wikiQueue = run.catch(() => null);
  return run;
}

async function wikiRequest(params) {
  const url = `${WIKI_API}?${new URLSearchParams({ format: "json", ...params })}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, "Api-User-Agent": USER_AGENT },
      signal: controller.signal,
    });
    if (res.status === 429) {
      const seconds = Number(res.headers.get("retry-after"));
      console.error("WIKIPEDIA RATE LIMIT: waiting before the next lookup");
      return { retryAfterMs: Math.min(10000, (Number.isFinite(seconds) ? seconds : 2) * 1000 + 300) };
    }
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ---------- geometry ----------

const EARTH_RADIUS_M = 6371000;
const toRad = (v) => (v * Math.PI) / 180;

function distanceMeters(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

function bearing(a, b) {
  const dLng = toRad(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(toRad(b.lat));
  const x =
    Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) -
    Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// "on your left" / "on your right" relative to the way the traveler walks,
// or a compass direction when it is not known which way they face.
function sideOf(from, to, heading) {
  const target = bearing(from, to);
  if (!Number.isFinite(heading)) {
    const names = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
    return `to the ${names[Math.round(target / 45) % 8]}`;
  }
  const turn = ((target - heading + 540) % 360) - 180;
  if (Math.abs(turn) <= 30) return "straight ahead";
  if (Math.abs(turn) >= 150) return "behind you";
  return turn > 0 ? "on your right" : "on your left";
}

// ---------- the places around an area (one request per ~1 km square) ----------

async function areaPlaces(point) {
  const lat = Math.round(point.lat / AREA_STEP) * AREA_STEP;
  const lng = Math.round(point.lng / AREA_STEP) * AREA_STEP;
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = recall(areaCache, key, AREA_TTL_MS);
  if (cached) return cached;

  const data = await wiki({
    action: "query",
    list: "geosearch",
    gscoord: `${lat}|${lng}`,
    gsradius: String(AREA_RADIUS_M),
    gslimit: "500",
    gsnamespace: "0",
  });
  if (!data?.query?.geosearch) return [];

  const places = data.query.geosearch.map((p) => ({ id: p.pageid, title: p.title, lat: p.lat, lng: p.lon }));
  remember(areaCache, key, places);
  saveDiskCache();
  return places;
}

async function placesAround(point, radius = 250) {
  const places = await areaPlaces(point);
  return places
    .map((p) => ({ ...p, distance: distanceMeters(point, p) }))
    .filter((p) => p.distance <= radius)
    .sort((a, b) => a.distance - b.distance);
}

// Description and introduction of articles, fetched in one request for up
// to 20 at a time and remembered for good.
async function articleTexts(ids) {
  const missing = ids.filter((id) => !textCache.has(id)).slice(0, 20);
  if (missing.length) {
    const data = await wiki({
      action: "query",
      pageids: missing.join("|"),
      prop: "description|extracts|pageprops",
      exintro: "1",
      explaintext: "1",
      exlimit: "max",
      ppprop: "disambiguation",
    });
    for (const page of Object.values(data?.query?.pages || {})) {
      const disambiguation = page.pageprops && page.pageprops.disambiguation !== undefined;
      textCache.set(Number(page.pageid), {
        at: Date.now(),
        value: disambiguation
          ? null
          : {
              description: page.description || "",
              extract: String(page.extract || "").replace(/\s+/g, " ").trim().slice(0, 2500),
            },
      });
    }
    if (data) saveDiskCache();
  }
  return new Map(ids.map((id) => [id, textCache.get(id)?.value || null]));
}

// A short introduction leaves the AI too little to retell (it then fills in
// from memory), so for a stop's story the start of the article body is
// fetched too, once, when the introduction is thin.
async function richText(id, text) {
  if (!text || text.extract.length >= 900 || text.rich) return text;
  const data = await wiki({
    action: "query",
    pageids: String(id),
    prop: "extracts",
    explaintext: "1",
    exsectionformat: "plain",
  });
  const body = String(data?.query?.pages?.[id]?.extract || "").replace(/\s+/g, " ").trim();
  if (!body) return text;
  const rich = { ...text, extract: body.slice(0, 3500), rich: true };
  textCache.set(Number(id), { at: Date.now(), value: rich });
  saveDiskCache();
  return rich;
}

// ---------- matching a stop of the plan to its article ----------

// Words that say nothing about which place is meant: matching an article on
// them alone once told the story of the wrong church.
const GENERIC_WORDS = new Set(
  ("the and visit walk walking explore tour stroll see view lunch dinner breakfast coffee break " +
    "travel metro tram bus taxi train ride back return to from at near area district old new " +
    "central centre center city town square plaza street park garden gardens edge time free " +
    "san santa sant saint del los las les des della der die das von van the evening morning afternoon")
    .split(" ")
);

function words(text, extraGeneric = new Set()) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !GENERIC_WORDS.has(w) && !extraGeneric.has(w));
}

// Small spelling differences between languages still count as the same word
// (catedral / cathedral, museo / museum).
function sameWord(a, b) {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5) return false;
  if (a.slice(0, 3) !== b.slice(0, 3)) return false;
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  // One letter apart for short words (toros is not torres), two for long ones.
  return rows[a.length][b.length] <= (Math.min(a.length, b.length) >= 7 ? 2 : 1);
}

// Words that name a kind of place, not a particular one: "museum" alone must
// not tie a stop to whichever museum happens to be near it.
const KIND_WORDS = new Set(
  ("museum museo museu musee museums church iglesia esglesia chiesa eglise cathedral catedral cattedrale " +
    "palace palacio palau palazzo palais tower torre torres beach playa platja spiaggia plage market mercado " +
    "mercat mercato marche jardines jardin jardi giardino giardini bridge puente pont ponte basilica monastery " +
    "convent castle castillo castell castello chateau fountain fuente fontana real royal national nacional " +
    "gallery galeria galleria theatre theater teatro teatre opera library biblioteca university universidad " +
    "art arts artes arte fine")
    .split(" ")
);

// Meals, coffee and getting around have no story worth looking up: the guide
// talks about them from the plan only.
const NO_STORY =
  /\b(lunch|dinner|breakfast|brunch|coffee|cafe|café|snack|drinks?|tapas|restaurant|bar|hotel|check[- ]?(in|out)|metro|tram|bus|taxi|train|transfer|airport|flight|arrival|arrive|departure|depart|home|rest|nap|bed)\b/i;

// "Walk to Lonja de la Seda" -> "Lonja de la Seda"
function placeName(title) {
  return String(title || "")
    .replace(/^(walk|travel|head|go|metro|tram|bus|taxi|train|ride)\s+(back\s+)?(to|towards?)\s+/i, "")
    .replace(/^(visit|explore|see|tour|stroll( through| around)?|admire|discover)\s+(the\s+)?/i, "")
    .replace(/^(morning|afternoon|evening|late afternoon)\s*:\s*/i, "")
    .trim();
}

const articleCache = new Map();

async function articleForStop(stop) {
  const key = `${String(stop.title).toLowerCase()}|${Number(stop.lat).toFixed(3)},${Number(stop.lng).toFixed(3)}`;
  const cached = recall(articleCache, key, STORY_TTL_MS);
  if (cached !== undefined) return cached;
  const article = await findArticle(stop);
  remember(articleCache, key, article);
  return article;
}

// The article of a stop: a place close to the stop whose title shares a
// distinctive word with the stop's name (never just the city's name). The
// texts are only fetched for the winner.
async function findArticle(stop) {
  const point = { lat: Number(stop.lat), lng: Number(stop.lng) };
  const name = placeName(stop.title);
  if (!name || NO_STORY.test(stop.title) || !Number.isFinite(point.lat) || !Number.isFinite(point.lng)) {
    return null;
  }

  const cityWords = new Set(words(`${stop.town || ""} ${stop.destination || ""}`));
  const wanted = words(name, cityWords);
  if (!wanted.length) return null;

  const isKind = (w) => KIND_WORDS.has(w);
  const judge = (place) => {
    const have = words(place.title, cityWords);
    const matched = have.filter((h) => wanted.some((w) => sameWord(w, h)));
    const distinctive = matched.filter((h) => !isKind(h)).length;
    const kinds = matched.length - distinctive;
    // A name-word in common is enough; a kind-word only when the article is
    // right at the stop, or its whole title is made of the stop's words.
    const coverage = have.length ? matched.length / have.length : 0;
    const accepted =
      distinctive > 0 ||
      (kinds > 0 && coverage >= 0.5 && (place.distance <= 150 || (coverage === 1 && place.distance <= 400)));
    return { ...place, score: distinctive * 2 + kinds, accepted, coverage };
  };

  const best = (await placesAround(point, 700))
    .map(judge)
    .filter((p) => p.accepted)
    // More shared words first; a title made mostly of the stop's words wins ties.
    .sort((a, b) => b.score - a.score || b.coverage - a.coverage || a.distance - b.distance)[0];
  if (!best) return null;

  const text = await richText(best.id, (await articleTexts([best.id])).get(best.id));
  return text ? { ...best, ...text } : null;
}

// ---------- what the guide says ----------

const VOICE_RULES = `Write it to be read aloud by a voice, in English: warm, lively and natural, like a real local tour guide walking next to the traveler. Plain sentences only: no lists, no markdown, no emoji, no brackets.
Every fact you state (dates, names, numbers, materials, who built it and why) must appear in the FACTS or the plan above; add nothing from your own memory, even if you are sure. If the facts are thin, say less rather than more. Describing what the traveler can see right now is fine only when the facts mention it.
Do not greet the traveler, do not write "the most surprising fact is", and do not end with a question or an offer to help.`;

function cleanDescription(text) {
  return String(text || "").replace(/\s+/g, " ").trim().slice(0, 400);
}

/**
 * The story told on arrival at a stop of the plan.
 */
async function arrivalStory(stop, nextStop) {
  const key = `arrive|${String(stop.title).toLowerCase()}|${Number(stop.lat).toFixed(3)},${Number(stop.lng).toFixed(3)}`;
  const cached = recall(storyCache, key, STORY_TTL_MS);
  const after = nextStop?.title ? ` When you are ready, we head on to ${placeName(nextStop.title) || nextStop.title}.` : "";
  if (cached) return { ...cached, text: `${cached.text}${after}` };

  const article = await articleForStop(stop);
  const plan = cleanDescription(stop.description);
  const prompt = article
    ? `The traveler has just arrived at "${stop.title}". Tell them about it as their tour guide, in 50 to 100 words: what it is, the most interesting part of its history, and what to look at while standing there. Finish with one practical tip from the plan if it has one.

FACTS (Wikipedia, "${article.title}"):
${article.extract}

THE PLAN FOR THIS STOP:
${plan || "(no notes)"}

${VOICE_RULES}`
    : `The traveler has just arrived at "${stop.title}". In 30 to 50 words, tell them what the plan has for them here: what to do, see or order, and how long to stay. No history: you have no facts about this place beyond the plan.

THE PLAN FOR THIS STOP:
${plan || "(no notes)"}

${VOICE_RULES}`;

  const text = await writeGuideText(prompt, article ? 350 : 180);
  const story = { text, source: article ? article.title : null, placeId: article ? article.id : null };
  remember(storyCache, key, story);
  saveDiskCache();
  return { ...story, text: `${text}${after}` };
}

/**
 * A short remark about a notable place the traveler is walking past, or null
 * when nothing worth mentioning is close (then no AI call is made at all).
 */
async function nearbyRemark({ point, heading, told = [], skip = [], radius = 100 }) {
  const toldIds = new Set(told.map(Number));
  const skipWords = skip.flatMap((t) => words(placeName(t)));
  const close = (await placesAround(point, radius)).filter(
    (p) =>
      !toldIds.has(p.id) &&
      // The stop it is guiding to gets its own story on arrival.
      !(skipWords.length && words(p.title).some((w) => skipWords.some((s) => sameWord(w, s))))
  );
  if (!close.length) return null;

  // Up to five candidates in one request; the closest one with real content wins.
  const texts = await articleTexts(close.slice(0, 5).map((p) => p.id));
  const place = close.slice(0, 5).find((p) => texts.get(p.id)?.extract?.length > 80);
  if (!place) return null;
  const facts = texts.get(place.id);

  const key = `near|${place.id}`;
  let body = recall(storyCache, key, STORY_TTL_MS);
  if (!body) {
    body = await writeGuideText(
      `The traveler is walking past "${place.title}". In 30 to 50 words, point it out and share the most interesting fact about it. The app itself says first where the place is, so begin directly with the place's name as a noun phrase (for example "the Church of Santos Juanes, a Gothic church that ...") and never with "Right here", "Here is", "This is" or a direction. Do not say where it is, and do not write "the most interesting fact is".

FACTS (Wikipedia): ${facts.description ? `${facts.description}. ` : ""}${facts.extract.slice(0, 1200)}

${VOICE_RULES}`,
      200
    );
    remember(storyCache, key, body);
    saveDiskCache();
  }

  const where = sideOf(point, place, Number(heading));
  const meters = Math.max(10, Math.round(place.distance / 10) * 10);
  const lead =
    where === "straight ahead" ? "Straight ahead" : where === "behind you" ? "Just behind you" : where.charAt(0).toUpperCase() + where.slice(1);

  return {
    text: `${lead}, about ${meters} metres away: ${body
      .replace(/^(on your (left|right)|straight ahead|just behind you|behind you|to the [a-z-]+)[^:]{0,40}:\s*/i, "")
      .replace(/^The /, "the ")}`,
    placeId: place.id,
    source: place.title,
  };
}

/**
 * A short line for the start of each walk: where we are heading and a teaser
 * about the place from its Wikipedia description (no AI call needed).
 */
async function legIntro(stop, { distance, direction } = {}) {
  const article = await articleForStop(stop).catch(() => null);
  const d = article?.description;
  const teaser = d ? ` It is ${/^[aeiou]/i.test(d) ? "an" : "a"} ${d.charAt(0).toLowerCase()}${d.slice(1)}.` : "";
  const m = Number(distance);
  const far = Number.isFinite(m)
    ? m < 1000
      ? `${Math.max(10, Math.round(m / 10) * 10)} metres`
      : `${(m / 1000).toFixed(1)} kilometres`
    : "";
  const minutes = Number.isFinite(m) ? Math.max(1, Math.round(m / 80)) : null;
  const how = far
    ? ` It is about ${far}${direction ? ` to the ${direction}` : ""}, roughly ${minutes} minute${minutes === 1 ? "" : "s"} on foot.`
    : "";
  return { text: `Next up: ${placeName(stop.title) || stop.title}.${teaser}${how}`, placeId: article?.id ?? null };
}

module.exports = { arrivalStory, nearbyRemark, legIntro, placesAround, articleForStop };
