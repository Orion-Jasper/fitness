export const types = ["run", "strength", "rest"];
export const defaults = [
  "run",
  "strength",
  "rest",
  "run",
  "strength",
  "run",
  "rest",
];
export const pad = (n) => String(n).padStart(2, "0");
export const date = (d) =>
  [
    String(d.getFullYear()).padStart(4, "0"),
    pad(d.getMonth() + 1),
    pad(d.getDate()),
  ].join("-");
export const parse = (s) => new Date(s + "T12:00:00");
export function plus(s, n) {
  let d = parse(s);
  d.setDate(d.getDate() + n);
  return date(d);
}
export const weekday = (s) => (parse(s).getDay() + 6) % 7;
export const week = (s) =>
  Array.from({ length: 7 }, (_, i) => plus(s, i - weekday(s)));
export const valid = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && date(parse(s)) === s;
// Count local calendar days as UTC midnights to ignore daylight-saving offsets.
const start = "2026-12-28";
export function rotation(s) {
  const days = (Date.parse(s) - Date.parse(start)) / 86400000;
  return days % 2 === 0 ? "strength" : "run";
}
export function decode(raw) {
  const obj = (o) => o && typeof o === "object" && !Array.isArray(o);
  function check(v) {
    if (!v) throw Error("invalid backup");
  }
  check(obj(raw));
  const data =
    raw.version === 2
      ? raw
      : { version: 2, days: raw, plan: defaults, theme: "auto", goal: "" };
  const { days, plan, theme, goal, schedules = [] } = data;
  check(
    Array.isArray(schedules) &&
      schedules.every(
        (x) =>
          obj(x) &&
          valid(x.from) &&
          Array.isArray(x.plan) &&
          x.plan.length === 7 &&
          x.plan.every((t) => types.includes(t)),
      ),
  );
  const alternating =
    data.alternating ?? plan.every((t, i) => t === defaults[i]);
  check(
    typeof alternating === "boolean" &&
      schedules.every(
        (x) =>
          x.alternating === undefined || typeof x.alternating === "boolean",
      ),
  );
  const numeric = (v) =>
    v === "" ||
    (["number", "string"].includes(typeof v) && Number.isFinite(+v) && +v >= 0);
  check(
    obj(days) &&
      Array.isArray(plan) &&
      plan.length === 7 &&
      plan.every((t) => types.includes(t)) &&
      ["auto", "light", "dark"].includes(theme) &&
      numeric(goal),
  );
  for (const [s, r] of Object.entries(days)) {
    check(
      valid(s) &&
        obj(r) &&
        (!("original" in r) || types.includes(r.original)) &&
        (!("type" in r) || types.includes(r.type)) &&
        (!("status" in r) || ["", "done", "skip"].includes(r.status)),
    );
    check(
      ["km", "mins", "hr", "weight"].every((k) => !(k in r) || numeric(r[k])),
    );
    check(
      !("checks" in r) ||
        (Array.isArray(r.checks) &&
          r.checks.every((n) => Number.isInteger(n) && n >= 0 && n < 15)),
    );
    check(!("sets" in r) || [2, 3].includes(r.sets));
    if (!r.type && (r.status || r.km || r.mins || r.checks?.length || r.sets))
      r.type = plan[weekday(s)];
  }
  return { version: 2, days, plan, theme, goal, schedules, alternating };
}
export function routine(db, s) {
  const schedule = db.schedules.find((x) => x.from > s) || db;
  return schedule.alternating && s >= "2026-12-27"
    ? rotation(s)
    : schedule.plan[weekday(s)];
}
export function setPlan(db, from, plan, alternating) {
  db.schedules = db.schedules.filter((x) => x.from <= from);
  if (db.schedules.at(-1)?.from !== from)
    db.schedules.push({ from, plan: db.plan, alternating: db.alternating });
  db.plan = plan;
  db.alternating = alternating;
}
export const kind = (db, s) => db.days[s]?.type || routine(db, s);
export function swaps(db, s, today) {
  const active = (d) => {
    const r = db.days[d];
    return r?.status || r?.checks?.length || +r?.km || +r?.mins || +r?.hr;
  };
  if (active(s)) return [];
  const a = kind(db, s);
  return Array.from({ length: 7 }, (_, i) => plus(s, i + 1)).filter((d) => {
    const b = kind(db, d);
    if (d < today || active(d) || a === b) return false;
    const after = (x) => (x === s ? b : x === d ? a : kind(db, x));
    return [s, d].every(
      (x) =>
        after(x) === "rest" ||
        [-1, 1].every((i) => after(plus(x, i)) !== after(x)),
    );
  });
}
export function pace(k, m) {
  if (!(k > 0 && m > 0)) return "—";
  const v = Math.round((60 * m) / k);
  return Math.floor(v / 60) + "′" + pad(v % 60) + "″";
}
export function weights(days, today) {
  const list = Object.keys(days)
    .filter((d) => d <= today && +days[d].weight > 0)
    .sort();
  const recent = list.filter((d) => d >= plus(today, -6));
  return {
    list,
    avg: recent.length
      ? (
          recent.reduce((n, d) => n + Number(days[d].weight), 0) / recent.length
        ).toFixed(1)
      : "—",
  };
}
