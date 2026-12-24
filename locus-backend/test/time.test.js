const test = require("node:test");
const assert = require("node:assert/strict");
const { minutesOf, clock24, tripDayNumber } = require("../src/utils/time");

test("reads 12-hour and 24-hour times", () => {
  assert.equal(minutesOf("07:30 AM"), 450);
  assert.equal(minutesOf("12:00 AM"), 0);
  assert.equal(minutesOf("12:15 PM"), 735);
  assert.equal(minutesOf("7:05 p.m."), 1145);
  assert.equal(minutesOf("19.30"), 1170);
  assert.equal(minutesOf("soon"), null);
});

test("formats as 24-hour clock", () => {
  assert.equal(clock24("01:05 PM"), "13:05");
  assert.equal(clock24("whenever"), "whenever");
});

test("counts trip days from check-in", () => {
  assert.equal(tripDayNumber("2026-12-24", "2026-12-24"), 1);
  assert.equal(tripDayNumber("2026-12-24", "2026-12-26"), 3);
  assert.equal(tripDayNumber("2026-12-24", "2026-12-20"), -3);
  assert.equal(tripDayNumber("bad", "2026-12-24"), null);
});
