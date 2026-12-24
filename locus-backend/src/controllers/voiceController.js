const { synthesize, transcribe, publicUrl, hasKey } = require("../services/voiceService");
const { sendError } = require("../utils/httpError");

exports.status = (req, res) => {
  res.json({ enabled: hasKey() });
};

exports.transcribe = async (req, res) => {
  try {
    const raw = String(req.body?.audio || "").replace(/^data:[^;]+;base64,/, "");
    if (!raw) {
      return res.status(400).json({
        error: "No recording arrived",
        detail: "Record a question first, then send it.",
        code: "VOICE_NO_AUDIO",
      });
    }

    const audio = Buffer.from(raw, "base64");
    const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType.slice(0, 100) : "";
    const text = await transcribe(audio, mimeType);

    res.set("Cache-Control", "no-store");
    res.json({ text });
  } catch (err) {
    sendError(res, err, {
      label: "TRANSCRIBE ERROR:",
      message: "Could not understand the question",
    });
  }
};

exports.speak = async (req, res) => {
  try {
    const text = typeof req.body?.text === "string" ? req.body.text : "";
    const { fileName, fromCache } = await synthesize(text);

    // Audio proxy
    res.set("Cache-Control", "no-store");
    res.json({ audioUrl: publicUrl(fileName, req), cached: fromCache });
  } catch (err) {
    sendError(res, err, { label: "VOICE ERROR:", message: "Could not read the text out loud" });
  }
};
