const { generateTrip, chatAboutTrip } = require("../services/tripService");

exports.generate = async (req, res) => {
  try {
    const trip = await generateTrip(req.body.answers || {});
    res.json({ trip });
  } catch (err) {
  console.error("TRIP ERROR:", err);
  res.status(500).json({ error: "Could not generate trip", detail: err.message });
}
};

exports.chat = async (req, res) => {
  try {
    const { trip, message, mode, history } = req.body || {};
    const result = await chatAboutTrip({ trip, message, mode, history });
    res.json(result);
  } catch (err) {
    console.error("TRIP CHAT ERROR:", err);
    res.status(500).json({ error: "Could not update the trip", detail: err.message });
  }
};
