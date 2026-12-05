import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";
import { API_BASE_URL } from "../config/api";

const BASE_URL = API_BASE_URL.replace(/\/+$/, "");

const LEGACY_TRIPS_KEY = "locus.trips";
const LEGACY_CURRENT_KEY = "locus.currentTripId";

const claimedOwners = new Set();

const tripsKeyFor = (userId) =>
  userId ? `${LEGACY_TRIPS_KEY}.${userId}` : LEGACY_TRIPS_KEY;
const currentKeyFor = (userId) =>
  userId ? `${LEGACY_CURRENT_KEY}.${userId}` : LEGACY_CURRENT_KEY;

async function currentSession() {
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session ?? null;
  } catch (e) {
    return null;
  }
}

async function currentUserId() {
  return (await currentSession())?.user?.id ?? null;
}

async function claimLegacyTrips(userId) {
  if (!userId || claimedOwners.has(userId)) return;
  claimedOwners.add(userId);

  try {
    const targetKey = tripsKeyFor(userId);
    const existing = await AsyncStorage.getItem(targetKey);
    if (existing) return;

    const legacy = await AsyncStorage.getItem(LEGACY_TRIPS_KEY);
    if (!legacy) return;

    await AsyncStorage.setItem(targetKey, legacy);
    await AsyncStorage.removeItem(LEGACY_TRIPS_KEY);

    const legacyCurrent = await AsyncStorage.getItem(LEGACY_CURRENT_KEY);
    if (legacyCurrent) {
      await AsyncStorage.setItem(currentKeyFor(userId), legacyCurrent);
      await AsyncStorage.removeItem(LEGACY_CURRENT_KEY);
    }
  } catch (e) {
    console.log("COULD NOT MOVE TRIPS TO THE ACCOUNT:", e.message);
  }
}

async function ownerKeys() {
  const userId = await currentUserId();
  if (userId) await claimLegacyTrips(userId);

  return {
    tripsKey: tripsKeyFor(userId),
    currentKey: currentKeyFor(userId),
  };
}

async function readTrips() {
  try {
    const { tripsKey } = await ownerKeys();
    const raw = await AsyncStorage.getItem(tripsKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.log("COULD NOT READ TRIPS:", e.message);
    return [];
  }
}

async function writeLocalTrips(trips) {
  const { tripsKey } = await ownerKeys();
  await AsyncStorage.setItem(tripsKey, JSON.stringify(trips));
}

async function writeTrips(trips) {
  await writeLocalTrips(trips);
  scheduleUpload();
}

// Account sync

const SYNC_TIMEOUT_MS = 8000;
const UPLOAD_DELAY_MS = 1500;
let uploadTimer = null;
let syncing = null;

async function syncWithAccount() {
  if (syncing) return syncing;

  syncing = (async () => {
    const session = await currentSession();
    const token = session?.access_token;
    if (!token) return null;

    const local = await readTrips();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SYNC_TIMEOUT_MS);

    try {
      const res = await fetch(`${BASE_URL}/api/trips/saved`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ trips: local }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`server answered ${res.status}`);

      const body = await res.json();
      if (!Array.isArray(body?.trips)) return null;

      if ((await currentUserId()) !== session.user.id) return null;
      await writeLocalTrips(body.trips);
      return body.trips;
    } catch (e) {
      console.log("COULD NOT SYNC TRIPS (kept on this device):", e.message);
      return null;
    } finally {
      clearTimeout(timer);
    }
  })();

  try {
    return await syncing;
  } finally {
    syncing = null;
  }
}

function scheduleUpload() {
  clearTimeout(uploadTimer);
  uploadTimer = setTimeout(() => {
    syncWithAccount().catch(() => {});
  }, UPLOAD_DELAY_MS);
}

export async function getTrips() {
  const synced = await syncWithAccount();
  return synced ?? readTrips();
}

export async function getCurrentTrip() {
  const trips = await getTrips();
  if (!trips.length) return null;

  const { currentKey } = await ownerKeys();
  const id = await AsyncStorage.getItem(currentKey).catch(() => null);
  return trips.find((trip) => trip.id === id) ?? trips[0];
}

export async function setCurrentTripId(id) {
  if (!id) return;
  const { currentKey } = await ownerKeys();
  await AsyncStorage.setItem(currentKey, String(id));
}

export function isTripFinished(trip) {
  return Boolean(trip?.status === "finished" || trip?.finishedAt);
}

export function tripRating(trip) {
  const rating = Math.round(Number(trip?.rating));
  if (!Number.isFinite(rating)) return 0;
  return Math.min(5, Math.max(0, rating));
}

export async function finishTrip(id, rating) {
  if (!id) return null;

  const trips = await readTrips();
  const index = trips.findIndex((trip) => trip.id === id);
  if (index === -1) return null;

  const value = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)));
  const now = new Date().toISOString();
  trips[index] = {
    ...trips[index],
    status: "finished",
    rating: value,
    finishedAt: now,
    updatedAt: now,
  };

  await writeTrips(trips);

  const { currentKey } = await ownerKeys();
  const currentId = await AsyncStorage.getItem(currentKey).catch(() => null);
  if (currentId === String(id)) {
    const next = trips.find((trip) => trip.id !== id && !trip.finishedAt);
    if (next) {
      await AsyncStorage.setItem(currentKey, String(next.id));
    } else {
      await AsyncStorage.removeItem(currentKey);
    }
  }

  return trips[index];
}

export async function saveTrip(trip) {
  if (!trip) return null;

  const trips = await readTrips();
  const id = trip.id || `trip-${Date.now()}`;
  const now = new Date().toISOString();
  const saved = { ...trip, id, createdAt: trip.createdAt || now, updatedAt: now };
  const index = trips.findIndex((t) => t.id === id);

  if (index === -1) {
    trips.unshift(saved);
  } else {
    trips[index] = saved;
  }

  await writeTrips(trips);
  return saved;
}

// Display helpers

const fmtDate = (iso) => {
  if (!iso) return "";
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

export function tripDayCount(trip) {
  return Array.isArray(trip?.days) ? trip.days.length : 0;
}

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
