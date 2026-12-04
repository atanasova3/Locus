const { getSavedTrips, syncSavedTrips } = require("../services/savedTripsService");

function tokenOf(req) {
  const header = String(req.get("authorization") || "");
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
}

function fail(res, err) {
  console.error("SAVED TRIPS ERROR:", err.message);
  res.status(err.status || 500).json({ error: "Could not sync your trips", detail: err.message });
}

exports.list = async (req, res) => {
  try {
    res.set("Cache-Control", "no-store");
    res.json({ trips: await getSavedTrips(tokenOf(req)) });
  } catch (err) {
    fail(res, err);
  }
};

exports.sync = async (req, res) => {
  try {
    res.set("Cache-Control", "no-store");
    res.json({ trips: await syncSavedTrips(tokenOf(req), req.body?.trips) });
  } catch (err) {
    fail(res, err);
  }
};
