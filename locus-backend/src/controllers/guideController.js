const { arrivalStory, nearbyRemark, legIntro } = require("../services/guideService");

function point(body) {
  const lat = Number(body?.lat);
  const lng = Number(body?.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

function stopFrom(raw) {
  if (!raw || typeof raw !== "object" || !raw.title) return null;
  return {
    title: String(raw.title).slice(0, 200),
    description: String(raw.description || "").slice(0, 1000),
    lat: Number(raw.lat),
    lng: Number(raw.lng),
    town: String(raw.town || "").slice(0, 100),
    destination: String(raw.destination || "").slice(0, 100),
  };
}

// One endpoint for every moment of the walk:
// - "leg":     a new stop is next (where to, how far, a teaser)
// - "nearby":  something notable is close to the traveler (or nothing: text null)
// - "arrived": the story of the stop the traveler is standing at
exports.narrate = async (req, res) => {
  const body = req.body || {};
  const stop = stopFrom(body.stop);

  try {
    let result = null;

    if (body.event === "arrived") {
      if (!stop) return res.status(400).json({ error: "No stop given" });
      result = await arrivalStory(stop, stopFrom(body.nextStop));
    } else if (body.event === "leg") {
      if (!stop) return res.status(400).json({ error: "No stop given" });
      result = await legIntro(stop, { distance: body.distance, direction: body.direction });
    } else if (body.event === "nearby") {
      const here = point(body);
      if (!here) return res.status(400).json({ error: "No position given" });
      result = await nearbyRemark({
        point: here,
        heading: body.heading,
        told: Array.isArray(body.told) ? body.told.slice(-200) : [],
        skip: stop ? [stop.title] : [],
      });
    } else {
      return res.status(400).json({ error: "Unknown event" });
    }

    res.set("Cache-Control", "no-store");
    res.json(result || { text: null });
  } catch (err) {
    console.error("GUIDE ERROR:", err.message);
    res.status(500).json({ error: "The guide could not talk right now", detail: err.message });
  }
};
