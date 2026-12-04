// Live weather for Loki's answers. Open-Meteo needs no key, which keeps the
// traveler's questions like "what is the weather today" answerable.
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const TIMEOUT_MS = 2500;
const TTL_MS = 15 * 60 * 1000;

const cache = new Map();

const WMO = {
  0: "clear sky",
  1: "mostly clear",
  2: "partly cloudy",
  3: "overcast",
  45: "fog",
  48: "freezing fog",
  51: "light drizzle",
  53: "drizzle",
  55: "heavy drizzle",
  56: "freezing drizzle",
  57: "freezing drizzle",
  61: "light rain",
  63: "rain",
  65: "heavy rain",
  66: "freezing rain",
  67: "freezing rain",
  71: "light snow",
  73: "snow",
  75: "heavy snow",
  77: "snow grains",
  80: "light showers",
  81: "showers",
  82: "heavy showers",
  85: "snow showers",
  86: "heavy snow showers",
  95: "thunderstorm",
  96: "thunderstorm with hail",
  99: "thunderstorm with heavy hail",
};

function describeCode(code) {
  return WMO[code] || "mixed conditions";
}

async function getJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Where the traveler actually is. The first item of the trip is usually waking
// up at home, so taking it gave the weather of the home town; instead use the
// day the traveler is on (or the days at the destination) and the median of
// its stops, which ignores the airport and the odd far-away item.
function coordsFromTrip(trip, todayIndex = 0) {
  const days = Array.isArray(trip?.days) ? trip.days : [];
  const atDestination = days.length > 2 ? days.slice(1, -1) : days;
  const today = todayIndex >= 1 ? days[todayIndex - 1] : null;
  const chosen = today && atDestination.includes(today) ? [today] : atDestination;

  const points = chosen
    .flatMap((day) => (Array.isArray(day?.items) ? day.items : []))
    .map((item) => ({ lat: Number(item?.lat), lng: Number(item?.lng) }))
    .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng) && (p.lat || p.lng));

  if (!points.length) return null;

  const town = chosen.map((day) => day?.town).find((t) => typeof t === "string" && t.trim());
  return {
    lat: Number(median(points.map((p) => p.lat)).toFixed(3)),
    lng: Number(median(points.map((p) => p.lng)).toFixed(3)),
    label: town ? `${town.trim()}${trip?.destination ? `, ${trip.destination}` : ""}` : "",
  };
}

async function locate(destination) {
  const name = String(destination || "").trim();
  if (!name) return null;

  const data = await getJson(
    `${GEO_URL}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`
  );
  const hit = data?.results?.[0];

  if (!hit) return null;

  return { lat: hit.latitude, lng: hit.longitude, label: `${hit.name}, ${hit.country || ""}`.replace(/, $/, "") };
}

function formatForecast(data, label) {
  const current = data?.current;
  const daily = data?.daily;
  const lines = [];

  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const weekday = (iso) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });

  lines.push(`LIVE WEATHER for ${label}. Today is ${weekday(today)} ${today}.`);

  if (current) {
    lines.push(
      `Now: ${Math.round(current.temperature_2m)}°C (feels like ${Math.round(
        current.apparent_temperature
      )}°C), ${describeCode(current.weather_code)}, rain ${current.precipitation ?? 0} mm, wind ${Math.round(
        current.wind_speed_10m
      )} km/h.`
    );
  }

  if (Array.isArray(daily?.time)) {
    daily.time.slice(0, 7).forEach((date, i) => {
      // Each date carries its weekday, so "tomorrow" is never matched to the wrong day.
      const tag = date === today ? " (today)" : date === tomorrow ? " (tomorrow)" : "";
      lines.push(
        `${weekday(date)} ${date}${tag}: ${Math.round(daily.temperature_2m_min[i])}-${Math.round(
          daily.temperature_2m_max[i]
        )}°C, ${describeCode(daily.weather_code[i])}, ${Math.round(
          daily.precipitation_probability_max?.[i] ?? 0
        )}% chance of rain.`
      );
    });

    if (daily.time.length < 7) {
      lines.push("The forecast covers only the next few days; later trip days have no reliable forecast.");
    }
  }

  return lines.join("\n");
}

/**
 * Returns a short live-weather block for the trip's destination, or "" when the
 * weather service is unreachable. Never throws: an answer without weather is
 * still better than no answer.
 */
async function weatherForTrip(trip, todayIndex = 0) {
  const label = String(trip?.destination || trip?.title || "").trim();
  if (!label) return "";

  const coords = coordsFromTrip(trip, todayIndex) || (await locate(label));
  if (!coords) return "";

  // Cached per place, so a day trip to another town gets its own forecast.
  const key = `${coords.lat},${coords.lng}`;
  const cached = cache.get(key);

  if (cached && Date.now() - cached.at < TTL_MS) return cached.text;

  const data = await getJson(
    `${FORECAST_URL}?latitude=${coords.lat}&longitude=${coords.lng}` +
      "&current=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m" +
      "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code" +
      "&timezone=auto&forecast_days=7"
  );

  if (!data) return "";

  const text = formatForecast(data, coords.label || label);
  cache.set(key, { at: Date.now(), text });

  return text;
}

module.exports = { weatherForTrip };
