const { generateTrip } = require("../services/tripService");
const { chatAboutTrip, chatAboutTripStream } = require("../services/chatService");
const { sendError } = require("../utils/httpError");

const nowOf = (body) => (typeof body?.now === "string" ? body.now : "");

exports.generate = async (req, res) => {
  try {
    res.json({ trip: await generateTrip(req.body?.answers) });
  } catch (err) {
    sendError(res, err, { label: "TRIP ERROR:", message: "Could not generate trip" });
  }
};

// Streamed chat
exports.chatStream = async (req, res) => {
  const { trip, message, history } = req.body || {};
  let started = false;

  try {
    await chatAboutTripStream({
      trip,
      message,
      history,
      voice: req.body?.voice === true,
      now: nowOf(req.body),
      onDelta: (text) => {
        if (!text) return;
        if (!started) {
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("X-Accel-Buffering", "no");
        }
        started = true;
        res.write(text);
      },
    });
    if (!started) res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end();
  } catch (err) {
    if (started) {
      console.error("TRIP CHAT STREAM ERROR:", err.message);
      res.end();
      return;
    }
    sendError(res, err, {
      label: "TRIP CHAT STREAM ERROR:",
      message: "Could not answer the question",
    });
  }
};

exports.chat = async (req, res) => {
  try {
    const { trip, message, mode, history } = req.body || {};
    res.json(await chatAboutTrip({ trip, message, mode, history, now: nowOf(req.body) }));
  } catch (err) {
    sendError(res, err, { label: "TRIP CHAT ERROR:", message: "Could not update the trip" });
  }
};
