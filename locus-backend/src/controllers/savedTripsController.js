const { getSavedTrips, syncSavedTrips } = require("../services/savedTripsService");
const { sendError } = require("../utils/httpError");

const fail = (res, err) =>
  sendError(res, err, { label: "SAVED TRIPS ERROR:", message: "Could not sync your trips" });

exports.list = async (req, res) => {
  try {
    res.set("Cache-Control", "no-store");
    res.json({ trips: await getSavedTrips(req.user) });
  } catch (err) {
    fail(res, err);
  }
};

exports.sync = async (req, res) => {
  try {
    res.set("Cache-Control", "no-store");
    res.json({ trips: await syncSavedTrips(req.user, req.body?.trips) });
  } catch (err) {
    fail(res, err);
  }
};
