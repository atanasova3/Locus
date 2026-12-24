const { sendError, httpError } = require("../utils/httpError");

const MAX_KEYS = 10000;

// Fixed-window limit per user (or IP)
function rateLimit({ name, limit, windowMs, message = "Too many requests. Please slow down." }) {
  const hits = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.user?.id || req.ip || "unknown";
    let entry = hits.get(key);

    if (!entry || now - entry.start >= windowMs) {
      if (!entry && hits.size >= MAX_KEYS) {
        for (const [k, e] of hits) if (now - e.start >= windowMs) hits.delete(k);
        if (hits.size >= MAX_KEYS) hits.delete(hits.keys().next().value);
      }
      entry = { start: now, count: 0 };
      hits.set(key, entry);
    }

    entry.count += 1;
    if (entry.count > limit) {
      const wait = Math.ceil((entry.start + windowMs - now) / 1000);
      res.set("Retry-After", String(wait));
      return sendError(res, httpError(message, 429, { code: "RATE_LIMITED" }), {
        label: `RATE LIMIT ${name}:`,
        message,
      });
    }
    next();
  };
}

const MINUTE = 60 * 1000;

const limits = {
  generate: rateLimit({
    name: "generate",
    limit: 10,
    windowMs: 60 * MINUTE,
    message: "You can plan 10 trips per hour.",
  }),
  chat: rateLimit({
    name: "chat",
    limit: 60,
    windowMs: 10 * MINUTE,
    message: "Loki needs a short break. Try again in a few minutes.",
  }),
  speak: rateLimit({ name: "speak", limit: 150, windowMs: 10 * MINUTE }),
  transcribe: rateLimit({ name: "transcribe", limit: 60, windowMs: 10 * MINUTE }),
  guide: rateLimit({ name: "guide", limit: 150, windowMs: 10 * MINUTE }),
  sync: rateLimit({ name: "sync", limit: 120, windowMs: 10 * MINUTE }),
  register: rateLimit({
    name: "register",
    limit: 10,
    windowMs: 60 * MINUTE,
    message: "Too many sign-ups from this network. Try again later.",
  }),
  verify: rateLimit({ name: "verify", limit: 30, windowMs: 10 * MINUTE }),
  login: rateLimit({
    name: "login",
    limit: 20,
    windowMs: 10 * MINUTE,
    message: "Too many login attempts. Try again in a few minutes.",
  }),
};

module.exports = { rateLimit, limits };
