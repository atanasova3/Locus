const {
  generateTrip,
  chatAboutTrip,
  chatAboutTripStream,
} = require("../services/tripService");

exports.generate = async (req, res) => {
  try {
    const trip = await generateTrip(req.body.answers || {});
    res.json({ trip });
  } catch (err) {
  console.error("TRIP ERROR:", err);
  res.status(500).json({ error: "Could not generate trip", detail: err.message });
}
};

// faster answears 
exports.chatStream = async (req, res) => {
  const { trip, message, history, voice, now } = req.body || {};
  let started = false;

  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Accel-Buffering", "no");

  try {
    await chatAboutTripStream({
      trip,
      message,
      history,
      voice: voice === true,
      now: typeof now === "string" ? now : "",
      onDelta: (text) => {
        if (!text) return;
        started = true;
        res.write(text);
      },
    });

    res.end();
  } catch (err) {
    console.error("TRIP CHAT STREAM ERROR:", err.message);

    if (started) {
      // Part of the answer is already on the screen; end it there.
      res.end();
      return;
    }

    res.status(err.status || 500).json({
      error: "Could not answer the question",
      detail: err.message,
    });
  }
};

exports.chat = async (req, res) => {
  try {
    const { trip, message, mode, history, now } = req.body || {};
    const result = await chatAboutTrip({
      trip,
      message,
      mode,
      history,
      now: typeof now === "string" ? now : "",
    });
    res.json(result);
  } catch (err) {
    console.error("TRIP CHAT ERROR:", err);
    res.status(500).json({ error: "Could not update the trip", detail: err.message });
  }
};
