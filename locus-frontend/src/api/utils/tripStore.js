import AsyncStorage from "@react-native-async-storage/async-storage";

const TRIPS_KEY = "locus.trips";
const CURRENT_KEY = "locus.currentTripId";

async function readTrips() {
  try {
    const raw = await AsyncStorage.getItem(TRIPS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.log("COULD NOT READ TRIPS:", e.message);
    return [];
  }
}

async function writeTrips(trips) {
  await AsyncStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
}

export async function getTrips() {
  return readTrips();
}

export async function getCurrentTrip() {
  const trips = await readTrips();
  if (!trips.length) return null;

  const id = await AsyncStorage.getItem(CURRENT_KEY).catch(() => null);
  return trips.find((trip) => trip.id === id) ?? trips[0];
}

export async function setCurrentTripId(id) {
  if (!id) return;
  await AsyncStorage.setItem(CURRENT_KEY, String(id));
}

export async function saveTrip(trip) {
  if (!trip) return null;

  const trips = await readTrips();
  const id = trip.id || `trip-${Date.now()}`;
  const saved = { ...trip, id };
  const index = trips.findIndex((t) => t.id === id);

  if (index === -1) {
    trips.unshift(saved);
  } else {
    trips[index] = saved;
  }

  await writeTrips(trips);
  return saved;
}

// ----------------------------------------------------------------
// DISPLAY HELPERS
// ----------------------------------------------------------------

const fmtDate = (iso) => {
  if (!iso) return "";
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

export function tripDayCount(trip) {
  return Array.isArray(trip?.days) ? trip.days.length : 0;
}

// The trip card shows the country on top and the towns of the plan below it.
export function tripCountryLabel(trip) {
  return (
    trip?.destination ||
    trip?.answers?.destination ||
    trip?.title ||
    "My trip"
  );
}

export function tripTownsLabel(trip) {
  const towns = Array.isArray(trip?.towns)
    ? trip.towns.filter((t) => typeof t === "string" && t.trim())
    : [];

  return towns.join(", ");
}

export function tripDateLabel(trip) {
  if (!trip) return "No added date";

  const { checkIn, checkOut } = trip.answers ?? {};
  const from = fmtDate(checkIn);
  const to = fmtDate(checkOut);
  if (from && to) return `${from} → ${to}`;

  const days = tripDayCount(trip);
  if (days) return `Day 1 – ${days}`;

  return "No added date";
}

export function tripPeopleLabel(trip) {
  const { adults, children, rooms } = trip?.answers ?? {};

  if (adults == null && rooms == null) return "No added people";

  const parts = [];
  if (adults != null) parts.push(`${adults} ${adults === 1 ? "adult" : "adults"}`);
  if (children) parts.push(`${children} ${children === 1 ? "child" : "children"}`);
  if (rooms != null) parts.push(`${rooms} ${rooms === 1 ? "room" : "rooms"}`);

  return parts.join(" · ") || "No added people";
}
