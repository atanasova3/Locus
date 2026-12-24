// "07:30 PM" or "19:30" -> minutes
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

function clock24(time) {
  const total = minutesOf(time);
  if (total === null) return String(time || "");
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

// Day number of a date in the trip (1 = check-in), or null
function tripDayNumber(checkIn, date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(checkIn || ""))) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) return null;
  return (
    Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000) +
    1
  );
}

module.exports = { minutesOf, clock24, tripDayNumber };
