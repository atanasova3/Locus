const { isPaid, PAID_MODELS } = require("./models");

// Daily paid limit
const PAID_DAILY_LIMIT_USD = Number(process.env.LLM_PAID_DAILY_LIMIT_USD) || 0.5;
// Held per running paid call, so parallel calls cannot overshoot
const RESERVE_USD = Number(process.env.LLM_PAID_RESERVE_USD) || 0.02;

const spend = { day: "", usd: 0, reserved: 0, warned: "" };

function today() {
  return new Date().toISOString().slice(0, 10);
}

function rollDay() {
  if (spend.day !== today()) Object.assign(spend, { day: today(), usd: 0 });
}

function budgetLeft() {
  rollDay();
  return PAID_DAILY_LIMIT_USD - spend.usd - spend.reserved;
}

// Paid models usable right now
function activePaid(models = PAID_MODELS) {
  if (budgetLeft() >= RESERVE_USD) return models;
  if (spend.warned !== spend.day) {
    spend.warned = spend.day;
    console.error(
      `PAID MODELS PAUSED: $${spend.usd.toFixed(4)} spent today ` +
        `(limit $${PAID_DAILY_LIMIT_USD}), using free models until tomorrow (UTC)`
    );
  }
  return [];
}

// Hold budget for one paid call; false when none is left
function reserve(model) {
  if (!isPaid(model)) return () => {};
  if (budgetLeft() < RESERVE_USD) return false;
  spend.reserved += RESERVE_USD;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    spend.reserved = Math.max(0, spend.reserved - RESERVE_USD);
  };
}

function recordSpend(model, usage) {
  const cost = Number(usage?.cost);
  if (!isPaid(model) || !Number.isFinite(cost) || cost <= 0) return;
  rollDay();
  spend.usd += cost;
}

module.exports = { activePaid, reserve, recordSpend, spend, PAID_DAILY_LIMIT_USD, RESERVE_USD };
