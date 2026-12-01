const { synthesize, transcribe, publicUrl, hasKey } = require("../services/voiceService");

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
    const text = await transcribe(audio, req.body?.mimeType);

    res.set("Cache-Control", "no-store");
    res.json({ text });
  } catch (err) {
    console.error("TRANSCRIBE ERROR:", err.message);
    res.status(err.status || 500).json({
      error: "Could not understand the question",
      detail: err.message,
      code: err.code || null,
    });
  }
};

exports.speak = async (req, res) => {
  try {
    const text = req.body?.text;
    const { fileName, fromCache } = await synthesize(text);

    // Let the app play the MP3 straight from here, so the key never leaves the server.
    res.set("Cache-Control", "no-store");
    res.json({ audioUrl: publicUrl(fileName, req), cached: fromCache });
  } catch (err) {
    console.error("VOICE ERROR:", err.message);
    res.status(err.status || 500).json({
      error: "Could not read the text out loud",
      detail: err.message,
      code: err.code || null,
    });
  }
};
