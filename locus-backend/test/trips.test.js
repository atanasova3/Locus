const test = require("node:test");
const assert = require("node:assert/strict");
const { mergeTrips } = require("../src/services/savedTripsService");
const { applyDayEdits } = require("../src/services/chatService");
const { validateAnswers, buildTrip, MAX_TRIP_DAYS } = require("../src/services/tripService");

test("merge keeps every trip and the newer copy wins", () => {
  const phone = [
    { id: "a", updatedAt: "2026-01-02", name: "new" },
    { id: "b", updatedAt: "2026-01-01" },
  ];
  const laptop = [
    { id: "a", updatedAt: "2026-01-01", name: "old" },
    { id: "c", updatedAt: "2026-01-03" },
  ];
  const merged = mergeTrips(laptop, phone);
  assert.deepEqual(
    merged.map((t) => t.id),
    ["c", "a", "b"]
  );
  assert.equal(merged.find((t) => t.id === "a").name, "new");
});

test("merge ignores broken entries", () => {
  assert.deepEqual(mergeTrips([null, "x", { name: "no id" }], []), []);
});

test("day edits replace only the returned days", () => {
  const trip = {
    days: [
      { id: 1, items: [{ time: "09:00", title: "A", lat: 1, lng: 2 }] },
      { id: 2, items: [{ time: "10:00", title: "B", lat: 3, lng: 4 }] },
    ],
  };
  const out = applyDayEdits(
    {
      days: [
        { id: 2, items: [{ title: "C", lat: "5" }] },
        { id: 9, items: [] },
      ],
    },
    trip
  );
  assert.equal(out.days[0], trip.days[0]);
  assert.deepEqual(out.days[1].items[0], {
    time: "10:00",
    title: "C",
    description: "",
    lat: 5,
    lng: 4,
  });
  assert.equal(applyDayEdits({ days: [] }, trip), null);
});

test("trip answers are validated", () => {
  assert.equal(validateAnswers({ days: "3" }).days, 3);
  assert.equal(validateAnswers({}).days, 3);
  assert.throws(
    () => validateAnswers({ days: MAX_TRIP_DAYS + 1 }),
    (e) => e.statusCode === 400
  );
  assert.throws(
    () => validateAnswers({ days: 0 }),
    (e) => e.statusCode === 400
  );
  assert.throws(
    () => validateAnswers(null),
    (e) => e.statusCode === 400
  );
  assert.throws(
    () => validateAnswers({ days: 2, checkIn: "tomorrow" }),
    (e) => e.statusCode === 400
  );
});

test("the built trip has dates, weekdays and towns", () => {
  const trip = buildTrip(
    { days: 2, checkIn: "2026-12-24", destination: "Italy" },
    "Rome, Lazio - hotel area: Monti",
    [
      { day: 1, town: "Rome", items: [] },
      { day: 2, town: "Tivoli", items: [] },
    ]
  );
  assert.equal(trip.title, "2 days in Rome, Lazio");
  assert.deepEqual(trip.towns, ["Rome", "Tivoli"]);
  assert.deepEqual(
    trip.days.map((d) => [d.id, d.date, d.weekday]),
    [
      [1, "24", "T"],
      [2, "25", "F"],
    ]
  );
});
