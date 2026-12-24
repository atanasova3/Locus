// Model lists from .env
function envList(name) {
  return (process.env[name] || "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
}

const MODEL = (process.env.LLM_MODEL || "").trim();
const PREFERRED_MODELS = envList("LLM_MODEL_PREFERRED");
const CHAT_MODELS = envList("LLM_MODEL_CHAT");
const PAID_MODELS = envList("LLM_MODEL_PAID");
const PAID_CHAT_MODELS = envList("LLM_MODEL_PAID_CHAT");
const PAID_GUIDE_MODELS = envList("LLM_MODEL_PAID_GUIDE");

const isPaid = (model) =>
  PAID_MODELS.includes(model) ||
  PAID_CHAT_MODELS.includes(model) ||
  PAID_GUIDE_MODELS.includes(model);

// Free fallbacks
const FALLBACK_MODELS = [
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "~recursive/flint-latest:free",
  "recursive/flint-v1.1:free",
  "particle-ai/particle-1:free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3.5-lightning:free",
  "liquid/lfm-3-1.7b:free",
];

const TRIP_MODEL_POOL = (() => {
  const pool = PREFERRED_MODELS.length ? PREFERRED_MODELS : [MODEL].filter(Boolean);
  return [...new Set([...pool, ...CHAT_MODELS, ...FALLBACK_MODELS])].filter(
    (m) => !/toolcall/i.test(m)
  );
})();

const PROVEN_DAY_MODELS = [
  "baidu/ernie-5.5-flash-preview:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
];

const DAY_MODELS = [
  ...PROVEN_DAY_MODELS,
  ...TRIP_MODEL_POOL.filter((m) => !PROVEN_DAY_MODELS.includes(m)),
];

const FREE_CHAT_POOL = CHAT_MODELS.length ? CHAT_MODELS : TRIP_MODEL_POOL;

const hasConfiguredModel = () => Boolean(MODEL || PREFERRED_MODELS.length);

module.exports = {
  envList,
  isPaid,
  hasConfiguredModel,
  PAID_MODELS,
  PAID_CHAT_MODELS,
  PAID_GUIDE_MODELS,
  CHAT_MODELS,
  TRIP_MODEL_POOL,
  PROVEN_DAY_MODELS,
  DAY_MODELS,
  FREE_CHAT_POOL,
};
