import { API_BASE_URL } from "../config/api";

const BASE_URL = API_BASE_URL.replace(/\/+$/, "");
const GUIDE_TIMEOUT_MS = 25000;

function stopPayload(stop, trip) {
  if (!stop) return null;
  return {
    title: stop.title,
    description: stop.description,
    lat: stop.lat,
    lng: stop.lng,
    town: stop.town || "",
    destination: trip?.destination || trip?.answers?.destination || "",
  };
}

/**
 * Asks the tour guide what to say at this moment of the walk.
 * event: "leg" (a new stop is next), "nearby" (walking past something),
 * "arrived" (standing at the stop). Resolves with { text, placeId } where
 * text is null when there is nothing worth saying.
 */
export async function narrateGuide({ event, trip, stop, nextStop, position, heading, distance, direction, told }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GUIDE_TIMEOUT_MS);

  try {
    const res = await fetch(`${BASE_URL}/api/guide/narrate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event,
        stop: stopPayload(stop, trip),
        nextStop: stopPayload(nextStop, trip),
        lat: position?.lat,
        lng: position?.lng,
        heading: Number.isFinite(heading) ? heading : null,
        distance: Number.isFinite(distance) ? Math.round(distance) : null,
        direction: direction || null,
        told: Array.isArray(told) ? told : [],
      }),
      signal: controller.signal,
    });

    const body = await res.json().catch(() => null);
    if (!res.ok) throw new Error(body?.detail || body?.error || `The guide answered ${res.status}`);
    return { text: body?.text || null, placeId: body?.placeId ?? null };
  } catch (e) {
    if (e?.name === "AbortError") throw new Error("The guide took too long to answer.");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
