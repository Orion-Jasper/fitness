import test from "node:test";
import assert from "node:assert/strict";
import {
  plus,
  week,
  kind,
  decode,
  swaps,
  pace,
  weights,
  defaults,
} from "./model.js";
test("Monday week spans years, leap day and DST", () => {
  assert.deepEqual(week("2027-01-03"), [
    "2026-12-28",
    "2026-12-29",
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
    "2027-01-03",
  ]);
  assert.equal(plus("2028-03-01", -1), "2028-02-29");
  assert.equal(plus("2026-03-08", 1), "2026-03-09");
  assert.equal(plus("2026-11-01", 1), "2026-11-02");
});
test("legacy workout and schedule history", () => {
  const db = decode({ "2026-12-29": { checks: [0, 1], sets: 2 } });
  assert.deepEqual(
    week("2026-12-28").map((d) => kind(db, d)),
    ["run", "strength", "rest", "run", "strength", "run", "rest"],
  );
  db.schedules = [{ from: "2026-12-29", plan: defaults }];
  db.plan = Array(7).fill("rest");
  const copy = decode(JSON.parse(JSON.stringify(db)));
  assert.equal(kind(copy, "2026-12-28"), "run");
  assert.equal(kind(copy, "2026-12-29"), "strength");
  assert.equal(kind(copy, "2027-01-04"), "rest");
});
test("reject malformed dates, types and sets", () => {
  for (const data of [
    { "2026-02-29": {} },
    { "2026-12-01": { type: "unknown" } },
    { "2026-12-01": { checks: [15] } },
    { version: 3 },
  ])
    assert.throws(() => decode(data));
});
test("exchange checks both neighborhoods and preserves active dates", () => {
  const db = decode({}),
    s = "2026-12-29";
  assert.deepEqual(swaps(db, s, s), ["2026-12-30", "2027-01-03"]);
  db.days["2026-12-30"] = { status: "done" };
  assert.deepEqual(swaps(db, s, s), ["2027-01-03"]);
  db.days[s] = { checks: [0] };
  assert.deepEqual(swaps(db, s, s), []);
});
test("seven calendar days excludes old and future values", () => {
  assert.equal(
    weights(
      {
        "2026-12-21": { weight: 100 },
        "2026-12-22": { weight: "70" },
        "2026-12-28": { weight: 72 },
        "2026-12-29": { weight: 100 },
      },
      "2026-12-28",
    ).avg,
    "71.0",
  );
});
test("pace handles rounding and empty input", () => {
  assert.equal(pace(5, 26), "5′12″");
  assert.equal(pace(1, 5.999), "6′00″");
  assert.equal(pace(0, 26), "—");
});
