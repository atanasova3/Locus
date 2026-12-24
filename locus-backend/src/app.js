require("./config/env");

const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const tripRoutes = require("./routes/tripRoutes");
const voiceRoutes = require("./routes/voiceRoutes");
const guideRoutes = require("./routes/guideRoutes");
const { AUDIO_DIR } = require("./services/voiceService");
const { sendError, httpError } = require("./utils/httpError");

// Allowed web origins (empty = any)
const ORIGINS = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

function createApp() {
  const app = express();
  app.set("trust proxy", process.env.TRUST_PROXY === "true");

  app.use(cors(ORIGINS.length ? { origin: ORIGINS } : undefined));
  // Larger limit only on /transcribe
  app.use("/api/voice/transcribe", express.json({ limit: "12mb" }));
  app.use(express.json({ limit: "1mb" }));

  app.use("/voice", express.static(AUDIO_DIR, { maxAge: "1h" }));

  app.use("/api/trips", tripRoutes);
  app.use("/api/voice", voiceRoutes);
  app.use("/api/guide", guideRoutes);
  app.use("/api", authRoutes);

  app.use((req, res) => res.status(404).json({ error: "Not found" }));

  // Bad JSON, too large, anything else
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === "entity.too.large")
      return sendError(res, httpError("The request is too large.", 413));
    if (err.type === "entity.parse.failed")
      return sendError(res, httpError("The request is not valid JSON.", 400));
    return sendError(res, err, { label: "UNHANDLED:" });
  });

  return app;
}

function start(port = process.env.PORT || 5000) {
  const server = createApp().listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });

  // Long AI answers, but no endless uploads
  server.requestTimeout = 10 * 60 * 1000;
  server.headersTimeout = 60 * 1000;
  server.timeout = 0;
  return server;
}

if (require.main === module) start();

module.exports = { createApp, start };
