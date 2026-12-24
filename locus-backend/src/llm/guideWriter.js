const { PAID_CHAT_MODELS, PAID_GUIDE_MODELS, FREE_CHAT_POOL } = require("./models");
const { activePaid } = require("./spend");
const { callModel, tryModels } = require("./client");

const GUIDE_ATTEMPTS = 3;

// Short spoken text for the tour guide
async function writeGuideText(prompt, maxTokens = 400) {
  const paid = PAID_GUIDE_MODELS.length ? PAID_GUIDE_MODELS : PAID_CHAT_MODELS;
  const pool = [...new Set([...activePaid(paid), ...FREE_CHAT_POOL])];
  const tries = Math.min(pool.length, GUIDE_ATTEMPTS + (pool.length - FREE_CHAT_POOL.length));

  return tryModels({
    pool,
    tries,
    label: "GUIDE",
    run: async (attempt) => {
      const out = await callModel(prompt, maxTokens, attempt, {
        models: pool,
        json: false,
        reasoning: { enabled: false },
        idleMs: 12000,
        hardMs: 30000,
      });
      const text = String(out.content || "")
        .replace(/[*#_`]+/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!text) throw new Error("the guide wrote nothing");
      return text;
    },
  });
}

module.exports = { writeGuideText };
