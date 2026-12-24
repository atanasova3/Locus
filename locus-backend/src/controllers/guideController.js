const { arrivalStory, nearbyRemark, legIntro } = require("../services/guideService");
const { sendError } = require("../utils/httpError");

const finite = (value) =>
  value !== null && value !== "" && Number.isFinite(Number(value)) ? Number(value) : undefined;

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
      result = await legIntro(stop, {
        distance: finite(body.distance),
        direction: typeof body.direction === "string" ? body.direction.slice(0, 40) : "",
      });
    } else if (body.event === "nearby") {
      const here = point(body);
      if (!here) return res.status(400).json({ error: "No position given" });
      result = await nearbyRemark({
        point: here,
        heading: finite(body.heading),
        told: Array.isArray(body.told)
          ? body.told.slice(-200).map((t) => String(t).slice(0, 200))
          : [],
        skip: stop ? [stop.title] : [],
      });
    } else {
      return res.status(400).json({ error: "Unknown event" });
    }

    res.set("Cache-Control", "no-store");
    res.json(result || { text: null });
  } catch (err) {
    sendError(res, err, { label: "GUIDE ERROR:", message: "The guide could not talk right now" });
  }
};
