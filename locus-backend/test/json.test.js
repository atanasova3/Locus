const test = require("node:test");
const assert = require("node:assert/strict");
const { extractJson, repairJson } = require("../src/utils/json");

test("parses clean JSON", () => {
  assert.deepEqual(extractJson('{"a":1}'), { a: 1 });
});

test("strips think blocks and code fences", () => {
  assert.deepEqual(extractJson('<think>hmm</think>```json\n{"b":[1,2]}\n```'), { b: [1, 2] });
});

test("repairs a cut-off answer back to the last whole item", () => {
  const cut = '{"days":[{"day":1,"items":[{"t":"a"},{"t":"b"},{"t":"c';
  assert.deepEqual(extractJson(cut), { days: [{ day: 1, items: [{ t: "a" }, { t: "b" }] }] });
});

test("throws when there is no JSON at all", () => {
  assert.throws(() => extractJson("sorry, no plan"), /no JSON/);
});

test("repairJson gives up on hopeless text", () => {
  assert.equal(repairJson('{"a":]'), null);
});
