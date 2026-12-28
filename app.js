import {
  date,
  plus,
  parse,
  weekday,
  week,
  pad,
  decode,
  kind,
  swaps,
  types,
  setPlan,
  rotation,
  routine,
  pace,
  weights,
} from "./model.js";
import { moves, demo } from "./moves.js";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  nav = $("nav"),
  box = $("dialog");
const icons = [
  "M3 10 12 3l9 7v11h-6v-7H9v7H3Z",
  "M4 5h16v16H4ZM8 3v4m8-4v4M4 10h16M9 15l2 2 4-4",
  "M3 4v16h18M6 15l5-6 4 3 6-8",
  "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0Z",
  "M16 3a2 2 0 1 0 .01 0M5 11l3-4 5 1 3 4h4M13 8l-3 6 5 2v5M10 14l-3 5H3",
  "M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3ZM8 8q4-3 8 0m-4 3 2-3",
  "M5 12h14m-6-6 6 6-6 6",
  "M15 6l-6 6 6 6",
  "M9 6l6 6-6 6",
  "M6 6l12 12M18 6 6 18",
  "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z",
  "M12 8a4 4 0 1 0 .01 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
];
const icon = (i) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[i]}"/></svg>`;
const btn = (id, text, cls = "", attrs = "") =>
  `<button type="button" data-act="${id}" class="${cls}" ${attrs}>${text}</button>`;
const ib = (id, i, label) => btn(id, icon(i), "icon", `aria-label="${label}"`);
const row = (a, b, cls = "") => `<div class="row ${cls}">${a + b}</div>`;
const card = (html) => "<section>" + html + "</section>";
const stats = (items) =>
  '<div class="stats">' +
  items
    .map(
      ([label, n]) => `<div><small>${label}</small><strong>${n}</strong></div>`,
    )
    .join("") +
  "</div>";
const names = { run: "跑走结合", strength: "力量训练", rest: "休息恢复" },
  short = { run: "跑步", strength: "力量", rest: "休息" },
  labels = ["运动", "日历", "数据", "我的"],
  days = "一二三四五六日".split("");
const today = () => date(new Date()),
  md = (s) => +s.slice(5, 7) + "月" + +s.slice(8) + "日";
const key = "training-calendar-v2",
  legacy = "training-calendar-v1";
let db,
  blocked = false,
  page = 0,
  now = today(),
  sel = now,
  toastTimer,
  session;
try {
  db = decode(
    JSON.parse(
      localStorage.getItem(key) ?? localStorage.getItem(legacy) ?? "{}",
    ),
  );
} catch {
  db = decode({});
  blocked = true;
}
const rec = (s) => db.days[s] || {},
  type = (s) => kind(db, s),
  done = (s) => rec(s).status === "done";
function toast(msg) {
  $("output").textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("output").textContent = ""), 3000);
}
function save() {
  try {
    if (blocked) throw Error();
    localStorage.setItem(key, JSON.stringify(db));
    return true;
  } catch {
    alert("保存失败，原数据未覆盖。请导出当前记录并检查浏览器存储。");
    return false;
  }
}
function update(fields, s = sel) {
  db.days[s] = { ...rec(s), ...fields };
  save();
}
const dark = () =>
  db.theme === "dark" ||
  (db.theme === "auto" && matchMedia("(prefers-color-scheme:dark)").matches);
function theme() {
  document.documentElement.dataset.theme = dark() ? "dark" : "light";
  $("meta[name=theme-color]").content = dark() ? "#10171a" : "#f3f6f6";
}
matchMedia("(prefers-color-scheme:dark)").onchange = theme;
function grid(items, monthly = false) {
  return (
    '<div class="grid">' +
    days
      .map(
        (x, i) =>
          "<small>" + (!monthly && items[i] === now ? "今天" : x) + "</small>",
      )
      .join("") +
    (monthly ? "<span></span>".repeat(weekday(items[0])) : "") +
    items
      .map((s) => {
        const t = type(s),
          skip = rec(s).status === "skip";
        return btn(
          "day:" + s,
          `<span class="dot ${t} ${done(s) ? "done" : ""}">${!monthly && done(s) ? "✓" : +s.slice(-2)}</span><small class="${t}">${skip ? "取消" : monthly && done(s) ? "✓" : short[t]}</small>`,
          monthly && sel === s ? "active" : s === now ? "today" : "",
          `aria-label="${s} ${short[t]}"`,
        );
      })
      .join("") +
    "</div>"
  );
}
function home() {
  const w = week(now),
    planned = w.filter((s) => type(s) !== "rest" || rec(s).status === "skip"),
    n = planned.filter(done).length,
    t = type(now);
  const km = w.reduce((a, s) => a + (+rec(s).km || 0), 0),
    last = weights(db.days, now).list.at(-1);
  const tile = (id, i, label, value, unit) =>
    btn(
      id,
      row(label, icon(i)) +
        `<div><strong>${value}</strong> <small>${unit}</small></div>`,
      "tile",
    );
  return (
    `<section class="hero"><b>●　今日计划</b><h2>${names[t]}</h2><small>${{ run: "55–65 分钟 · 6.3 公里", strength: "5 个动作 · " + (rec(now).sets || 2) + " 组", rest: "放松散步 · 自主恢复" }[t]}</small>${btn("day:" + now, (done(now) ? "已打卡" : t === "rest" ? "查看安排" : "开始训练") + icon(6), "primary")}</section>` +
    card(
      row(
        "<h2>本周进度</h2>",
        `<div><strong>${n}</strong> <small>/ ${planned.length} 次</small></div>`,
      ) +
        `<progress max="${planned.length || 1}" value="${n}"></progress>` +
        grid(w),
    ) +
    '<div class="tiles">' +
    tile("tab:2", 4, "本周跑量", km.toFixed(2), "km") +
    tile(
      "weight",
      5,
      "最近体重",
      last ? Number(rec(last).weight).toFixed(1) : "—",
      "kg",
    ) +
    "</div>" +
    card(row("<h3>训练计划</h3>", btn("plan", "自定义 " + icon(8), "link")))
  );
}
function calendar() {
  const first = sel.slice(0, 8) + "01",
    m = parse(first);
  const dates = Array.from(
    { length: new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate() },
    (_, i) => plus(first, i),
  );
  const r = rec(sel),
    t = type(sel),
    future = sel > now;
  const title = row(
    "<h2>" + md(sel) + " · " + names[t] + "</h2>",
    "<em>" +
      (done(sel)
        ? "已完成"
        : r.status === "skip"
          ? "已取消"
          : future
            ? "计划中"
            : "待打卡") +
      "</em>",
  );
  let body = "<p>今天可以休息或轻松散步。</p>";
  if (t === "run")
    body =
      "<p>快走热身 5–10 分钟，跑走结合 55–65 分钟，参考距离 6.3 公里。</p>" +
      (future
        ? ""
        : stats([
            ["距离 km", +r.km || "—"],
            ["时间 min", +r.mins || "—"],
            ["配速 /km", pace(r.km, r.mins)],
          ]) +
          btn(
            "run",
            "记录跑步" + (+r.hr ? " · " + Number(r.hr) + " bpm" : ""),
            "wide",
          ));
  if (t === "strength")
    body =
      row(
        "<h3>动作清单</h3>",
        btn("sets", (r.sets || 2) + " 组 · 切换", "link"),
      ) +
      moves
        .map(
          ([name, count], i) =>
            '<div class="entry">' +
            row(
              btn("demo:" + i, name + " · " + count + icon(8), "link"),
              Array.from({ length: r.sets || 2 }, (_, j) => {
                const k = i * 3 + j;
                return btn(
                  "set:" + k,
                  r.checks?.includes(k) ? "✓" : j + 1,
                  r.checks?.includes(k) ? "active" : "",
                  future ? "disabled" : "",
                );
              }).join(""),
            ) +
            "</div>",
        )
        .join("") +
      (future ? "" : btn("start", "开始跟练", "wide primary"));
  return (
    card(
      row(
        ib("prev", 7, "上个月"),
        "<h2>" +
          m.getFullYear() +
          "年" +
          (m.getMonth() + 1) +
          "月</h2>" +
          ib("next", 8, "下个月") +
          btn("today", "今天", "link"),
      ) + grid(dates, true),
    ) +
    card(
      title +
        body +
        (t === "rest"
          ? ""
          : "<p>出现疼痛、胸闷、头晕或异常气短时请停止训练。</p>") +
        row(
          !future && r.status !== "skip"
            ? btn("check", done(sel) ? "撤销打卡" : "完成打卡", "primary")
            : "",
          done(sel) ? "" : btn("adjust", "调整计划"),
          "fill",
        ) +
        (!future
          ? btn(
              "weight",
              "晨起体重 · " + (+r.weight ? +r.weight + " kg" : "添加"),
              "wide link",
            )
          : ""),
    )
  );
}
function trend() {
  const { list, avg } = weights(db.days, now),
    last = list.at(-1),
    a = list.slice(-30);
  const values = a.map((s) => +rec(s).weight),
    lo = Math.min(...values) - 0.5,
    hi = Math.max(...values) + 0.5;
  const points = values.map((v, i) => [
    8 + (284 * i) / Math.max(1, a.length - 1),
    104 - (96 * (v - lo)) / (hi - lo),
  ]);
  const chart = last
    ? `<svg class="chart" viewBox="0 0 300 112" role="img" aria-label="最近30次体重"><path d="M0 12H300M0 56H300M0 100H300" stroke="currentColor" opacity=".18" stroke-dasharray="4 4"/><polyline points="${points.join(" ")}" fill="none" stroke="currentColor" stroke-width="2"/>${points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="currentColor"/>`).join("")}</svg>` +
      row("<small>" + a[0] + "</small>", "<small>" + last + "</small>")
    : "<p>记录晨起体重后，这里会显示变化趋势。</p>";
  const runs = Object.keys(db.days)
    .filter((s) => s <= now && (+rec(s).km || +rec(s).mins || +rec(s).hr))
    .sort()
    .reverse();
  return (
    card(
      row("<h2>体重趋势 · kg</h2>", btn("weight", "＋ 记体重", "primary")) +
        stats([
          ["最近记录", values.at(-1) ?? "—"],
          ["近 7 日均值", avg],
          ["阶段目标", +db.goal || "—"],
        ]) +
        chart +
        btn("goal", "设置阶段目标", "wide"),
    ) +
    card(
      "<h2>跑步记录</h2>" +
        (runs
          .map((s) => {
            const r = rec(s);
            return btn(
              "day:" + s,
              `<span>${s}<br>${+r.km || "—"} km · ${+r.mins || "—"} 分钟</span><span>${pace(r.km, r.mins)} /km<br>${+r.hr || "—"} bpm</span>`,
              "wide row",
            );
          })
          .join("") || "<p>在日历中选择跑步日，记录距离、时间和平均心率。</p>"),
    ) +
    card(
      "<h2>体重记录</h2>" +
        list
          .reverse()
          .map((s) =>
            btn("day:" + s, s + "　" + Number(rec(s).weight) + " kg", "wide"),
          )
          .join(""),
    )
  );
}
function settings() {
  return (
    card(
      '<h2>外观</h2><div class="row fill entry">' +
        ["跟随系统", "浅色", "深色"]
          .map((label, i) => {
            let t = ["auto", "light", "dark"][i];
            return btn("theme:" + t, label, t === db.theme ? "active" : "");
          })
          .join("") +
        "</div>",
    ) +
    card(
      row("<h2>本周安排</h2>", btn("plan", "自定义 " + icon(8), "link")) +
        week(now)
          .map(type)
          .map((t, i) =>
            row(
              "周" + days[i],
              '<b class="' + t + '">' + short[t] + "</b>",
              "entry",
            ),
          )
          .join(""),
    ) +
    card(
      "<h2>本地数据</h2><p>记录仅保存在当前浏览器。清除站点数据或更换设备前，请导出 JSON 备份。</p>" +
        row(btn("export", "导出备份"), btn("import", "恢复备份"), "fill"),
    ) +
    '<p class="center">动迹　·　V2.1</p>'
  );
}
function render() {
  theme();
  main.innerHTML =
    "<header><div><h1>" +
    ["我的运动", "训练日历", "运动数据", "我的设置"][page] +
    "</h1><small>" +
    md(now) +
    "　星期" +
    days[weekday(now)] +
    "</small></div>" +
    ib("toggle", dark() ? 11 : 10, "切换主题") +
    "</header>" +
    (blocked ? "<p>数据读取失败，已暂停写入。请检查存储或恢复备份。</p>" : "") +
    [home, calendar, trend, settings][page]();
  nav.innerHTML = labels
    .map((label, i) =>
      btn(
        "tab:" + i,
        icon(i) + label,
        "",
        page === i ? 'aria-current="page"' : "",
      ),
    )
    .join("");
}
function modal(title, html) {
  box.innerHTML = row("<h2>" + title + "</h2>", ib("close", 9, "关闭")) + html;
  if (!box.open) box.showModal();
}
function edit(title, fields, commit) {
  modal(
    title,
    "<form>" +
      fields
        .map(
          ([key, label, value, min, max, step, required]) =>
            `<label>${label}<input name="${key}" type="number" inputmode="${step === 1 ? "numeric" : "decimal"}" min="${min}" max="${max}" step="${step}" value="${+value || ""}" ${required ? "required" : ""}></label>`,
        )
        .join("") +
      '<button class="wide primary">保存</button></form>',
  );
  $("form").onsubmit = (e) => {
    e.preventDefault();
    commit(Object.fromEntries(new FormData(e.target)));
    box.close();
    render();
  };
}
function adjust() {
  const candidates = swaps(db, sel, now);
  const rest = candidates.find((s) => type(s) === "rest");
  modal(
    "调整计划",
    rec(sel).status === "skip"
      ? btn("reset", "恢复当天计划", "wide primary")
      : "<p>未来 7 天内，避开已有记录和交换后连续的同类训练。体重保留在原日期。</p>" +
          (rest
            ? btn(
                "swap:" + rest,
                "智能调休 · 移至 " + md(rest) + "，当天休息",
                "primary wide",
              )
            : "<p>没有合适的休息日可调换。</p>") +
          (candidates.length
            ? '<h3 class="entry">交换计划</h3>' +
              candidates
                .map((s) =>
                  btn(
                    "swap:" + s,
                    md(s) + " 周" + days[weekday(s)] + " · " + short[type(s)],
                    "wide",
                  ),
                )
                .join("")
            : "") +
          (type(sel) !== "rest" ? btn("skip", "取消当天训练", "wide") : "") +
          btn("reset", "按计划恢复当天", "wide link"),
  );
}
function plan() {
  modal(
    "训练计划",
    "<p>" +
      (db.alternating ? "当前每天交替，跨周继续。" : "当前按固定星期重复。") +
      " 修改从今天起生效，保留单独调整和已有记录。</p>" +
      btn(
        "alternate",
        "每日交替 · 今天" +
          short[rotation(now)] +
          "，明天" +
          short[rotation(plus(now, 1))],
        "wide " + (db.alternating ? "active" : ""),
      ) +
      "<h3 class='entry'>自定义固定周计划</h3>" +
      (db.alternating ? week(now).map(rotation) : db.plan)
        .map(
          (t, i) =>
            `<label class="row">周${days[i]}<select style="width:65%">${types.map((x) => `<option value="${x}" ${t === x ? "selected" : ""}>${short[x]}</option>`).join("")}</select></label>`,
        )
        .join("") +
      btn("savePlan", "保存固定周计划", "wide primary"),
  );
}
const file = $("input[type=file]");
file.onchange = async () => {
  try {
    const data = decode(JSON.parse(await file.files[0].text()));
    if (
      confirm(
        "恢复 " +
          Object.keys(data.days).length +
          " 天记录并覆盖当前 V2 数据和设置？",
      )
    ) {
      localStorage.setItem(key, JSON.stringify(data));
      db = data;
      blocked = false;
      render();
      toast("恢复成功");
    }
  } catch {
    alert("无法恢复，请检查备份格式和存储空间。");
  }
  file.value = "";
};
function mark(k) {
  const checks = rec(sel).checks || [];
  update({
    type: "strength",
    checks: checks.includes(k) ? checks.filter((n) => n !== k) : [...checks, k],
  });
}
function say(text) {
  if (session?.voice && window.speechSynthesis) {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-CN";
    speechSynthesis.speak(u);
  }
}
function finish() {
  clearInterval(session?.timer);
  if (session?.voice) window.speechSynthesis?.cancel();
  session = null;
}
box.onclose = () => {
  finish();
  rollover();
};
function step() {
  const { queue, pos, rest, voice, seconds } = session;
  const k = queue[pos];
  if (k === undefined) {
    finish();
    modal(
      "训练完成",
      "<p>所有动作已完成。</p>" +
        btn("check", done(sel) ? "返回日历" : "完成打卡", "wide primary"),
    );
    return;
  }
  const i = Math.floor(k / 3),
    [name, count, tip] = moves[i];
  const title = rest ? "组间休息" : name + " · 第" + ((k % 3) + 1) + "组";
  const timed = rest || i === 4;
  modal(
    title,
    (rest
      ? "<p>下一组 · " + name + "</p>"
      : demo(i) + "<p>" + count + " · " + tip + "</p>") +
      (timed ? '<div class="clock center"></div>' : "") +
      btn("advance", rest ? "跳过休息" : "完成本组", "primary wide") +
      row(
        btn(
          "voice",
          window.speechSynthesis
            ? "语音" + (voice ? "开" : "关")
            : "无语音支持",
          "link",
        ),
        btn("length", "组间 " + seconds + " 秒", "link"),
      ),
  );
  say(title + (rest ? "，下一组" + name : count));
  session.paused = false;
  session.end = timed ? Date.now() + (rest ? seconds : 20) * 1000 : 0;
  if (timed) {
    $(".clock").after(
      Object.assign(document.createElement("button"), {
        textContent: "暂停",
        className: "wide",
      }),
    );
    $(".clock + button").dataset.act = "pause";
    tick();
  }
}
function tick() {
  if (!session?.end || session.paused || !box.open) return;
  const left = Math.max(0, Math.ceil((session.end - Date.now()) / 1000));
  $(".clock").textContent = pad(Math.floor(left / 60)) + ":" + pad(left % 60);
  if (!left) advance();
}
function advance() {
  if (!session.rest) {
    mark(session.queue[session.pos++]);
    render();
  }
  session.rest = !session.rest;
  step();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-act]");
  if (!b) return;
  const [act, arg] = b.dataset.act.split(":");
  const r = rec(sel),
    t = type(sel);
  switch (act) {
    case "close":
      box.close();
      return;
    case "toggle":
      db.theme = dark() ? "light" : "dark";
      save();
      break;
    case "theme":
      db.theme = arg;
      save();
      break;
    case "tab":
      page = +arg;
      sel = now;
      scrollTo(0, 0);
      break;
    case "day":
    case "today":
      sel = arg || now;
      page = 1;
      break;
    case "prev":
    case "next": {
      const d = parse(sel);
      d.setMonth(d.getMonth() + (act === "next" ? 1 : -1), 1);
      if (d.getFullYear() >= 1000 && d.getFullYear() <= 9999) sel = date(d);
      break;
    }
    case "run":
      return edit(
        "跑步记录 · " + md(sel),
        [
          ["km", "距离（公里）", r.km, 0.01, 999, 0.01, true],
          ["mins", "时间（分钟）", r.mins, 0.01, 9999, 0.01, true],
          ["hr", "平均心率（次 / 分，选填）", r.hr, 1, 300, 1],
        ],
        (v) => update({ ...v, type: t }),
      );
    case "weight":
      return edit(
        "晨起体重 · " + md(sel),
        [["weight", "体重（kg，清空可删除）", r.weight, 30, 300, 0.1]],
        (v) => update(v),
      );
    case "goal":
      return edit(
        "阶段目标",
        [["goal", "目标体重（kg，清空可取消）", db.goal, 30, 300, 0.1]],
        (v) => {
          db.goal = v.goal;
          save();
        },
      );
    case "check":
      if (box.open) {
        box.close();
        if (done(sel)) return;
      }
      update({ type: t, status: done(sel) ? "" : "done" });
      toast(done(sel) ? "打卡成功" : "已撤销打卡");
      break;
    case "adjust":
      return adjust();
    case "reset":
      update({
        type: r.status === "skip" && r.original ? r.original : routine(db, sel),
        status: "",
      });
      box.close();
      break;
    case "skip":
      update({ type: "rest", status: "skip", original: t });
      box.close();
      break;
    case "swap":
      if (swaps(db, sel, now).includes(arg)) {
        const other = type(arg);
        db.days[arg] = { ...rec(arg), type: t };
        update({ type: other });
        toast("已与 " + md(arg) + " 交换");
      }
      box.close();
      break;
    case "plan":
      return plan();
    case "alternate":
    case "savePlan": {
      const alternate = act === "alternate";
      setPlan(
        db,
        now,
        alternate
          ? db.plan
          : [...box.querySelectorAll("select")].map((el) => el.value),
        alternate,
      );
      save();
      box.close();
      break;
    }
    case "import":
      file.click();
      return;
    case "export": {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(db)], { type: "application/json" }),
      );
      link.download = "fitness-" + now + ".json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 3000);
      return;
    }
    case "sets":
      update({ type: t, sets: r.sets === 3 ? 2 : 3 });
      break;
    case "set":
      mark(+arg);
      break;
    case "demo":
      return modal(moves[arg][0], demo(+arg) + "<p>" + moves[arg][2] + "</p>");
    case "start": {
      const all = moves.flatMap((_, i) =>
        Array.from({ length: r.sets || 2 }, (_, j) => i * 3 + j),
      );
      let queue = all.filter((k) => !r.checks?.includes(k));
      if (!queue.length) {
        if (!confirm("全部组已完成，重新跟练并清空组记录？")) return;
        update({ checks: [], status: "" });
        queue = all;
        render();
      }
      session = {
        queue,
        pos: 0,
        rest: false,
        seconds: 60,
        voice: true,
        timer: setInterval(tick, 200),
      };
      return step();
    }
    case "advance":
      return advance();
    case "length":
      session.seconds = session.seconds === 60 ? 90 : 60;
      if (session.rest) step();
      else b.textContent = "组间 " + session.seconds + " 秒";
      return;
    case "voice":
      session.voice = !session.voice;
      if (!session.voice) window.speechSynthesis?.cancel();
      else say("语音已开启");
      b.textContent = session.voice ? "语音开" : "语音关";
      return;
    case "pause":
      if (session.paused) {
        session.end = Date.now() + session.paused;
        session.paused = 0;
        b.textContent = "暂停";
      } else {
        session.paused = Math.max(1, session.end - Date.now());
        b.textContent = "继续";
      }
      return;
  }
  render();
  if (act === "day") main.lastElementChild.scrollIntoView({ block: "start" });
});
function rollover() {
  const d = today();
  if (d !== now && !box.open) {
    if (sel === now) sel = d;
    now = d;
    render();
  }
}
setInterval(rollover, 15000);
document.addEventListener("visibilitychange", rollover);
render();
if ("serviceWorker" in navigator) {
  const sw = navigator.serviceWorker;
  const upgrading = Boolean(sw.controller);
  sw.addEventListener("controllerchange", () => {
    if (upgrading) toast("新版本已就绪，请刷新页面");
  });
  sw.register("./sw.js", { updateViaCache: "none" })
    .then((reg) => {
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && navigator.onLine) reg.update().catch(() => {});
      });
    })
    .catch(() => toast("离线缓存不可用"));
}
