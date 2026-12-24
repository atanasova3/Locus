const { supabaseAdminClient } = require("../config/supabase");
const { httpError } = require("../utils/httpError");

// Account trips

const BUCKET = "user-trips";
let bucketReady = null;
const MAX_TRIPS = 200;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

function client() {
  if (!supabaseAdminClient) {
    throw httpError("Supabase is not configured on the server.", 503);
  }
  return supabaseAdminClient;
}

async function ensureBucket() {
  if (!bucketReady) {
    bucketReady = (async () => {
      const { data } = await client().storage.getBucket(BUCKET);
      if (data) return;
      const { error } = await client().storage.createBucket(BUCKET, { public: false });
      if (error && !/already exists/i.test(error.message)) throw error;
    })().catch((e) => {
      bucketReady = null;
      throw e;
    });
  }
  return bucketReady;
}

function fileFor(userId) {
  return `${userId}.json`;
}

async function readTrips(userId) {
  await ensureBucket();
  const { data, error } = await client().storage.from(BUCKET).download(fileFor(userId));
  if (error) {
    if (
      /not.?found|does not exist|404/i.test(
        `${error.message} ${error.statusCode || ""} ${error.status || ""}`
      )
    ) {
      return [];
    }
    throw error;
  }
  try {
    const parsed = JSON.parse(await data.text());
    return Array.isArray(parsed?.trips) ? parsed.trips : [];
  } catch (e) {
    return [];
  }
}

function stamp(trip) {
  const t = Date.parse(trip?.updatedAt || trip?.finishedAt || trip?.createdAt || "");
  return Number.isFinite(t) ? t : 0;
}

function mergeTrips(a, b) {
  const byId = new Map();
  [...a, ...b].forEach((trip) => {
    if (!trip || typeof trip !== "object" || !trip.id) return;
    const known = byId.get(trip.id);
    if (!known || stamp(trip) >= stamp(known)) byId.set(trip.id, trip);
  });
  return [...byId.values()].sort((x, y) => stamp(y) - stamp(x));
}

async function writeTrips(userId, trips) {
  await ensureBucket();
  const body = JSON.stringify({ trips, updatedAt: new Date().toISOString() });
  const { error } = await client().storage.from(BUCKET).upload(fileFor(userId), Buffer.from(body), {
    contentType: "application/json",
    upsert: true,
  });
  if (error) throw error;
}

async function getSavedTrips(user) {
  return readTrips(user.id);
}

async function syncSavedTrips(user, trips) {
  if (trips !== undefined && !Array.isArray(trips)) throw httpError("trips must be a list.", 400);
  const incoming = trips || [];
  if (incoming.length > MAX_TRIPS) throw httpError(`You can keep at most ${MAX_TRIPS} trips.`, 413);

  const stored = await readTrips(user.id);
  const merged = mergeTrips(stored, incoming).slice(0, MAX_TRIPS);
  if (Buffer.byteLength(JSON.stringify(merged)) > MAX_FILE_BYTES) {
    throw httpError("Your saved trips are too large to sync.", 413);
  }

  if (JSON.stringify(merged) !== JSON.stringify(stored)) {
    await writeTrips(user.id, merged);
  }
  return merged;
}

module.exports = { getSavedTrips, syncSavedTrips, mergeTrips, readTrips, writeTrips };
