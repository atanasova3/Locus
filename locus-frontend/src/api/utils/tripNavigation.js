const EARTH_RADIUS_M = 6371000;

// STEPS THAT ARE PART OF THE ROUTINE, NOT A PLACE TO GUIDE TO
const ROUTINE_TITLE =
  /^(wake up|go to bed|bedtime|sleep|check[- ]?in|check[- ]?out|wind down|pack(ing)?\b|leave (the )?hotel|return to (the )?hotel|breakfast at (the )?hotel)/i;

export function toPoint(item) {
  const lat = Number(item?.lat);
  const lng = Number(item?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat === 0 && lng === 0) return null;
  return { lat, lng };
}

// Every place of the plan, in chronological order, that has real coordinates.
export function flattenTripStops(trip) {
  const days = Array.isArray(trip?.days) ? trip.days : [];
  const all = [];

  days.forEach((day, dayIndex) => {
    const items = Array.isArray(day?.items) ? day.items : [];
    items.forEach((item, itemIndex) => {
      const point = toPoint(item);
      if (!point) return;
      all.push({
        id: `${day.id ?? dayIndex + 1}-${itemIndex}`,
        title: String(item.title || "Stop").trim(),
        description: String(item.description || "").trim(),
        time: String(item.time || "").trim(),
        day: day.day ?? dayIndex + 1,
        town: day.town || "",
        ...point,
      });
    });
  });

  const sights = all.filter((stop) => !ROUTINE_TITLE.test(stop.title));
  return sights.length ? sights : all;
}

export function distanceMeters(from, to) {
  if (!from || !to) return null;

  const toRad = (value) => (value * Math.PI) / 180;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function bearingDegrees(from, to) {
  if (!from || !to) return null;

  const toRad = (value) => (value * Math.PI) / 180;
  const dLng = toRad(to.lng - from.lng);
  const y = Math.sin(dLng) * Math.cos(toRad(to.lat));
  const x =
    Math.cos(toRad(from.lat)) * Math.sin(toRad(to.lat)) -
    Math.sin(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.cos(dLng);

  return (Math.atan2(y, x) * 180) / Math.PI;
}

const COMPASS = [
  "north",
  "north-east",
  "east",
  "south-east",
  "south",
  "south-west",
  "west",
  "north-west",
];

export function compassLabel(bearing) {
  if (!Number.isFinite(bearing)) return null;
  const index = Math.round(((bearing % 360) + 360) % 360 / 45) % 8;
  return COMPASS[index];
}

export function formatDistance(meters) {
  if (!Number.isFinite(meters)) return "";
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function walkMinutes(meters) {
  if (!Number.isFinite(meters)) return "";
  return Math.max(1, Math.round(meters / 80));
}

export function isArrived(meters, threshold = 55) {
  return Number.isFinite(meters) && meters <= threshold;
}

// The stop of the plan that is closest to where the traveler actually is.
export function nearestStop(stops, point) {
  if (!point || !Array.isArray(stops) || !stops.length) return null;

  let best = null;

  stops.forEach((stop, index) => {
    const distance = distanceMeters(point, stop);
    if (!Number.isFinite(distance)) return;
    if (!best || distance < best.distance) best = { index, distance, stop };
  });

  return best;
}

// LOKI'S INSTRUCTION: WHERE TO GO, AND WHAT IS AROUND IT
export function buildNarration({ stop, nextStop, distance, bearing, locating = false, locationNote = "" }) {
  if (!stop) {
    return "There is no stop in this plan yet. Add a trip plan and I will guide you through it.";
  }

  const fact = stop.description.replace(/\s+/g, " ").trim();
  const parts = [];

  if (Number.isFinite(distance)) {
    if (isArrived(distance)) {
      parts.push(`You are at ${stop.title}. Take it in.`);
      if (fact) parts.push(fact);
      parts.push(
        nextStop
          ? `When you are ready, ${nextStop.title} is the next stop of your plan.`
          : "This is the last stop of your plan. Enjoy it."
      );
    } else {
      const heading = compassLabel(bearing);
      parts.push(
        `${heading ? `Head ${heading}` : "Head on"} for ${formatDistance(distance)} ` +
          `(${walkMinutes(distance)} min on foot) and you will be at ${stop.title}.`
      );
      if (fact) parts.push(`On the way: ${fact}`);
      if (nextStop) parts.push(`After that: ${nextStop.title}.`);
    }
  } else {
    if (locating) {
      parts.push(`One moment, I am finding you on the map. Meanwhile: ${stop.title}.`);
    } else if (locationNote) {
      parts.push(`I cannot see your location — ${locationNote} Here is where we are going: ${stop.title}.`);
    } else {
      parts.push(`I cannot see your location yet, so here is where we are going: ${stop.title}.`);
    }
    if (fact) parts.push(fact);
    if (nextStop) parts.push(`Then ${nextStop.title}.`);
  }

  return parts.join(" ");
}

export function googleMapsApiKey() {
  return process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "";
}

// GOOGLE STATIC MAP: THE ROUTE OF THE PLAN PLUS THE TRAVELER
export function buildStaticMapUrl({
  stops = [],
  user = null,
  width = 400,
  height = 600,
  mode = "plan",
  heading = 0,
}) {
  const key = googleMapsApiKey();
  if (!key) return null;

  const points = stops.slice(0, 10);
  if (!points.length) return null;

  const w = Math.max(200, Math.min(640, Math.round(width)));
  const h = Math.max(200, Math.min(640, Math.round(height)));

  const params = [`size=${w}x${h}`, `key=${encodeURIComponent(key)}`];
  const url = () => `https://maps.googleapis.com/maps/api/staticmap?${params.join("&")}`;
  const turn = Math.round((((Number(heading) || 0) % 360) + 360) % 360);

  // FOLLOW MODES: THE CAMERA SITS ON THE TRAVELER, SO EVERY NEW POSITION MOVES THE MAP
  if (mode === "firstPerson" || mode === "satellite") {
    const center = user || points[0];
    const satellite = mode === "satellite";

    params.push(`maptype=${satellite ? "satellite" : "roadmap"}`);
    params.push(`center=${center.lat},${center.lng}`);

    if (satellite) {
      params.push("zoom=18");
    } else {
      params.push("zoom=19", "pitch=45", `heading=${turn}`);
    }

    // The traveler, so it is clear where "you" are (the live map draws its own).
    if (user) {
      params.push(`markers=color:0x2F6BFF|size:mid|label:Y|${center.lat},${center.lng}`);
    }

    const target = points.reduce(
      (best, stop) => (distanceMeters(center, stop) < distanceMeters(center, best) ? stop : best),
      points[0]
    );
    if (distanceMeters(center, target) > 15) {
      params.push(`markers=color:0x405D38|size:mid|${target.lat},${target.lng}`);
    }

    return url();
  }

  params.push("maptype=roadmap");

  if (points.length > 1) {
    const path = points.map((p) => `${p.lat},${p.lng}`).join("|");
    params.push(`path=color:0x405D38cc|weight:5|${path}`);
    params.push(`markers=color:0x9C6E68|size:small|${path}`);
  } else {
    params.push(`markers=color:0x9C6E68|size:small|${points[0].lat},${points[0].lng}`);
  }

  if (user) {
    params.push(`markers=color:0x2F6BFF|size:mid|label:Y|${user.lat},${user.lng}`);
  }

  return url();
}
