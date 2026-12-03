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

function coordsFromTrip(trip) {
  for (const day of Array.isArray(trip?.days) ? trip.days : []) {
    for (const item of Array.isArray(day?.items) ? day.items : []) {
      const lat = Number(item?.lat);
      const lng = Number(item?.lng);

      if (Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng)) {
        return { lat, lng };
      }
    }
  }

  return null;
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

  lines.push(`LIVE WEATHER for ${label}. Today is ${new Date().toISOString().slice(0, 10)}.`);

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
      lines.push(
        `${date}: ${Math.round(daily.temperature_2m_min[i])}-${Math.round(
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
async function weatherForTrip(trip) {
  const label = String(trip?.destination || trip?.title || "").trim();
  if (!label) return "";

  const key = label.toLowerCase();
  const cached = cache.get(key);

  if (cached && Date.now() - cached.at < TTL_MS) return cached.text;

  const coords = coordsFromTrip(trip) || (await locate(label));
  if (!coords) return "";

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
