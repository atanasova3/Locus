const { generateTrip } = require("../services/tripService");

exports.generate = async (req, res) => {
  try {
    const trip = await generateTrip(req.body.answers || {});
    res.json({ trip });
  } catch (err) {
  console.error("TRIP ERROR:", err);
  res.status(500).json({ error: "Could not generate trip", detail: err.message });
}
};