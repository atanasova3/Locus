const test = require("node:test");
const assert = require("node:assert/strict");

process.env.LLM_MODEL_PAID = "paid/model";
process.env.LLM_PAID_DAILY_LIMIT_USD = "0.05";
process.env.LLM_PAID_RESERVE_USD = "0.02";
const { reserve, recordSpend, activePaid, spend } = require("../src/llm/spend");

test("parallel paid calls cannot overshoot the daily limit", () => {
  const a = reserve("paid/model");
  const b = reserve("paid/model");
  assert.ok(a && b);
  assert.equal(reserve("paid/model"), false, "a third call would pass the limit");
  assert.deepEqual(activePaid(["paid/model"]), []);
  a();
  assert.ok(reserve("paid/model"));
});

test("free models never use the budget", () => {
  assert.equal(typeof reserve("free/model:free"), "function");
});

test("real cost is recorded", () => {
  const before = spend.usd;
  recordSpend("paid/model", { cost: 0.01 });
  recordSpend("free/model", { cost: 5 });
  assert.equal(Number((spend.usd - before).toFixed(4)), 0.01);
});
