// The weather of one day of the plan: its real date, its place, then the forecast.

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const toISO = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// The day's date: counted from the trip start, or read off the day number the plan carries.
export function tripDayISO(trip, dayIndex = 0) {
  const checkIn = trip?.answers?.checkIn;

  if (checkIn) {
    const start = new Date(`${checkIn}T00:00:00`);
    if (!Number.isNaN(start.getTime())) {
      const date = new Date(start);
      date.setDate(date.getDate() + dayIndex);
      return toISO(date);
    }
  }

  const rawDate = String(trip?.days?.[dayIndex]?.date ?? "").trim();

  // A plan that already carries a full date needs no counting.
  if (/^\d{4}-\d{2}-\d{2}/.test(rawDate)) return rawDate.slice(0, 10);

  const dayNumber = Number(rawDate.replace(/\D/g, ""));
  if (!dayNumber || dayNumber > 31) return null;

  const today = new Date();
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  let date = new Date(today.getFullYear(), today.getMonth(), dayNumber);
  if (date < startOfToday) {
    date = new Date(today.getFullYear(), today.getMonth() + 1, dayNumber);
  }

  return toISO(date);
}

export function tripDayDateLabel(iso) {
  if (!iso) return "";
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

// The places of the day carry their own coordinates, so the forecast is local to them.
export function tripDayCoords(trip, dayId) {
  const day = trip?.days?.find((d) => d.id === dayId) ?? trip?.days?.[0];
  const items = Array.isArray(day?.items) ? day.items : [];

  const located = items.find(
    (item) => Number.isFinite(Number(item?.lat)) && Number.isFinite(Number(item?.lng))
  );

  if (located) {
    return { lat: Number(located.lat), lng: Number(located.lng) };
  }

  return null;
}

const CONDITIONS = [
  { codes: [0], text: "Clear sky", icon: "sunny-outline" },
  { codes: [1], text: "Mostly clear", icon: "partly-sunny-outline" },
  { codes: [2], text: "Partly cloudy", icon: "partly-sunny-outline" },
  { codes: [3], text: "Overcast", icon: "cloud-outline" },
  { codes: [45, 48], text: "Fog", icon: "cloudy-outline" },
  { codes: [51, 53, 55, 56, 57], text: "Drizzle", icon: "rainy-outline" },
  { codes: [61, 63, 65, 66, 67], text: "Rain", icon: "rainy-outline" },
  { codes: [71, 73, 75, 77], text: "Snow", icon: "snow-outline" },
  { codes: [80, 81, 82], text: "Rain showers", icon: "rainy-outline" },
  { codes: [85, 86], text: "Snow showers", icon: "snow-outline" },
  { codes: [95, 96, 99], text: "Thunderstorm", icon: "thunderstorm-outline" },
];

export function weatherCondition(code) {
  const found = CONDITIONS.find((condition) =>
    condition.codes.includes(Number(code))
  );

  return found ?? { text: "No forecast", icon: "cloud-outline" };
}

// Open-Meteo needs no key and gives the daily numbers for one exact date.
export async function getDayWeather({ lat, lng, dateISO }) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !dateISO) return null;

  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: "auto",
    start_date: dateISO,
    end_date: dateISO,
  });

  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error("No forecast for this day yet");
  }

  const data = await response.json();
  const daily = data?.daily;

  if (!daily?.time?.length) {
    throw new Error("No forecast for this day yet");
  }

  return {
    date: daily.time[0],
    code: daily.weather_code?.[0],
    min: daily.temperature_2m_min?.[0],
    max: daily.temperature_2m_max?.[0],
    rain: daily.precipitation_probability_max?.[0],
  };
}
