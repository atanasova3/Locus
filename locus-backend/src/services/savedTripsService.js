const { supabaseAdminClient } = require("../config/supabase");

// ==================================================
// TRIPS SAVED TO THE ACCOUNT
// Each account's trips live in one private JSON file in Supabase Storage, so
// the phone and the computer see the same trips. Only this server (with the
// secret key) can read the bucket, and it only hands out the file of the
// account whose session token came with the request.
// ==================================================

const BUCKET = "user-trips";
let bucketReady = null;

function storageError(message, status = 500) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function client() {
  if (!supabaseAdminClient) {
    throw storageError("Supabase is not configured on the server.", 503);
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

// The account behind a Supabase session token, or an error for a bad token.
async function userFromToken(token) {
  if (!token) throw storageError("Sign in to sync your trips.", 401);
  const { data, error } = await client().auth.getUser(token);
  if (error || !data?.user?.id) throw storageError("Your session has expired. Sign in again.", 401);
  return data.user;
}

function fileFor(userId) {
  return `${userId}.json`;
}

async function readTrips(userId) {
  await ensureBucket();
  const { data, error } = await client().storage.from(BUCKET).download(fileFor(userId));
  if (error) {
    // No file yet: this account has not saved a trip anywhere.
    if (/not.?found|does not exist|404/i.test(`${error.message} ${error.statusCode || ""} ${error.status || ""}`)) {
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

// Every trip from both sides; when both have the same trip, the one changed
// last wins. Nothing is ever dropped, so two devices cannot erase each other.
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
  const { error } = await client()
    .storage.from(BUCKET)
    .upload(fileFor(userId), Buffer.from(body), {
      contentType: "application/json",
      upsert: true,
    });
  if (error) throw error;
}

async function getSavedTrips(token) {
  const user = await userFromToken(token);
  return readTrips(user.id);
}

// Merges the device's trips into the account and returns the full list.
async function syncSavedTrips(token, trips) {
  const user = await userFromToken(token);
  const incoming = Array.isArray(trips) ? trips : [];
  const stored = await readTrips(user.id);
  const merged = mergeTrips(stored, incoming);

  if (JSON.stringify(merged) !== JSON.stringify(stored)) {
    await writeTrips(user.id, merged);
  }
  return merged;
}

module.exports = { getSavedTrips, syncSavedTrips, mergeTrips, readTrips, writeTrips };
