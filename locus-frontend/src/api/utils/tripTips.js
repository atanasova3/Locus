// Practical tips for one day of the plan, from its own stops and its forecast.

const has = (text, words) =>
  words.some((word) => String(text ?? "").toLowerCase().includes(word));

const startOfDay = (time) => {
  const match = String(time ?? "").match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return null;

  let hour = Number(match[1]);
  const minutes = Number(match[2]);
  const suffix = (match[3] ?? "").toUpperCase();

  if (suffix === "PM" && hour < 12) hour += 12;
  if (suffix === "AM" && hour === 12) hour = 0;

  return hour * 60 + minutes;
};

const earliest = (items) =>
  items.reduce((best, item) => {
    const value = startOfDay(item.time);
    if (value == null) return best;
    return best == null || value < best ? value : best;
  }, null);

const latest = (items) =>
  items.reduce((best, item) => {
    const value = startOfDay(item.time);
    if (value == null) return best;
    return best == null || value > best ? value : best;
  }, null);

export function buildDayTips({ trip, day, weather } = {}) {
  const items = Array.isArray(day?.items) ? day.items : [];
  const tips = [];
  const add = (icon, text) => {
    if (text && !tips.some((tip) => tip.text === text)) tips.push({ icon, text });
  };

  const first = items[0];
  const last = items[items.length - 1];

  if (first?.time) {
    add("alarm-outline", `The day starts at ${first.time} with ${first.title}.`);
  }

  // Tips from the weather of that same day.
  if (weather) {
    const code = Number(weather.code);
    const rain = Number(weather.rain);
    const max = Number(weather.max);
    const min = Number(weather.min);

    if (Number.isFinite(rain) && rain >= 50) {
      add(
        "umbrella-outline",
        `${Math.round(rain)}% chance of rain — take an umbrella.`
      );
    }

    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) {
      add("rainy-outline", "Rain is forecast — a light rain jacket helps.");
    }

    if ([71, 73, 75, 77, 85, 86].includes(code)) {
      add("snow-outline", "Snow is forecast — warm, waterproof shoes.");
    }

    if (Number.isFinite(max) && max >= 28) {
      add("sunny-outline", `Around ${Math.round(max)}° at midday — water, sunscreen, a hat.`);
    }

    if (Number.isFinite(min) && min <= 5) {
      add("thermometer-outline", `Down to ${Math.round(min)}° — take a warm layer.`);
    }
  }

  // Tips from the stops themselves.
  const text = items
    .map((item) => `${item.title ?? ""} ${item.description ?? ""}`)
    .join(" ");

  if (has(text, ["walk", "hike", "stairs", "old town"])) {
    add("footsteps-outline", "A lot of walking today — comfortable shoes.");
  }

  if (has(text, ["museum", "gallery", "cathedral", "church", "tickets"])) {
    add("ticket-outline", "Check opening hours and book tickets the night before.");
  }

  if (has(text, ["train", "metro", "bus", "tram"])) {
    add("subway-outline", "Keep your transit tickets at hand and validate them.");
  }

  if (has(text, ["reservation", "book", "booking"])) {
    add("bookmark-outline", "Reservations: screenshot them so they work offline.");
  }

  if (has(text, ["beach", "swim", "pool"])) {
    add("water-outline", "Swim or beach time: towel, sunscreen and water.");
  }

  if (has(text, ["market", "street food"])) {
    add("cash-outline", "Markets often prefer cash — keep small notes.");
  }

  if (items.length) {
    add(
      "navigate-outline",
      `${items.length} stops today — open the plan before you leave the hotel.`
    );
  }

  if (latest(items) != null && latest(items) - earliest(items) > 12 * 60) {
    add("battery-charging-outline", "A long day: carry a power bank for your phone.");
  }

  if (last?.time) {
    add("moon-outline", `The last stop ends at ${last.time}, so plan the way back.`);
  }

  add("card-outline", "Keep your ID and a card on you, separate from the day bag.");

  return tips.slice(0, 8);
}
