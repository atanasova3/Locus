import { apiUrl, authHeaders, responseError } from "./http";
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

export async function narrateGuide({
  event,
  trip,
  stop,
  nextStop,
  position,
  heading,
  distance,
  direction,
  told,
}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GUIDE_TIMEOUT_MS);

  try {
    const res = await fetch(apiUrl("/api/guide/narrate"), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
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

    if (!res.ok) throw await responseError(res, "The guide could not answer");
    const body = await res.json().catch(() => null);
    return { text: body?.text || null, placeId: body?.placeId ?? null };
  } catch (e) {
    if (e?.name === "AbortError") throw new Error("The guide took too long to answer.");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
