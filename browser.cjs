const fs = require("node:fs");
const server = require("node:http")
  .createServer((req, res) => {
    const name = req.url.replace(/^\/fitness\//, "") || "index.html";
    if (
      !/^[\w-]+\.(js|json|html|css|png|svg)$/.test(name) ||
      !fs.existsSync(name)
    ) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader(
      "Content-Type",
      {
        js: "application/javascript",
        html: "text/html",
        css: "text/css",
        json: "application/json",
        png: "image/png",
        svg: "image/svg+xml",
      }[name.split(".")[1]],
    );
    res.end(fs.readFileSync(name));
  })
  .listen(8767, "127.0.0.1");
server.unref();
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    console.log(browser.version());
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      timezoneId: "Asia/Shanghai",
    });
    const p = await ctx.newPage(),
      url = "http://127.0.0.1:8767/fitness/";
    p.on("pageerror", (e) => {
      console.error(e);
      process.exitCode = 1;
    });
    p.setDefaultTimeout(3500);
    await p.clock.install({ time: new Date("2026-12-22T10:00:00+08:00") });
    await p.goto(url);
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    const click = (id) =>
        p
          .locator('[data-act="' + id + '"]')
          .first()
          .click(),
      has = async (t) =>
        assert((await p.locator("body").innerText()).includes(t), t);
    const shot = (name) =>
      p.screenshot({
        path: require("node:os").tmpdir() + "/fitness-" + name + ".png",
      });
    await shot("home");
    for (const width of [320, 375, 390, 430]) {
      await p.setViewportSize({ width, height: 760 });
      for (let i = 0; i < 4; i++) {
        await click("tab:" + i);
        if (width === 375 && i === 1) await shot("calendar");
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
    }
    console.log("16 widths/pages pass");
    await click("tab:1");
    await click("demo:0");
    await shot("move");
    await click("close");
    await p.evaluate(() => {
      window.prompts = [];
      const speech = window.speechSynthesis;
      const speak = speech.speak.bind(speech);
      speech.speak = (u) => {
        window.prompts.push(u.text);
        speak(u);
      };
    });
    await click("start");
    await has("第1组");
    await click("advance");
    await has("组间休息");
    await click("pause");
    await p.clock.fastForward(61000);
    await has("组间休息");
    await click("pause");
    await p.clock.fastForward(61000);
    await has("第2组");
    assert(
      (await p.evaluate(() => window.prompts)).some((t) =>
        t.includes("组间休息"),
      ),
    );
    for (let i = 1; i < 8; i++) {
      await click("advance");
      await click("advance");
    }
    await has("上斜平板支撑 · 第1组");
    await p.clock.fastForward(21000);
    await click("advance");
    await p.clock.fastForward(21000);
    await has("训练完成");
    await click("close");
    await click("check");
    await has("撤销打卡");
    await click("check");
    console.log("strength pass");
    await click("day:2026-12-21");
    await click("run");
    for (const [k, v] of Object.entries({ km: 5, mins: 26, hr: 145 }))
      await p.fill("[name=" + k + "]", String(v));
    await clickSave();
    async function clickSave() {
      await p.click("form button");
    }
    await has("5′12″");
    await click("weight");
    await p.fill("[name=weight]", "71.2");
    await clickSave();
    await click("tab:2");
    await click("goal");
    await p.fill("[name=goal]", "69");
    await clickSave();
    await click("toggle");
    await p.reload();
    await has("71.2");
    assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
    console.log("run weight theme pass");
    await click("tab:3");
    await click("plan");
    await p.locator("select").first().selectOption("rest");
    await click("savePlan");
    const download = p.waitForEvent("download");
    await click("export");
    const path = await (await download).path();
    p.on("dialog", (d) => {
      console.log(d.message());
      return d.accept();
    });
    await p.locator("[type=file]").setInputFiles(path);
    await p.getByText("恢复成功").waitFor();
    await ctx.setOffline(true);
    await p.reload();
    await has("我的运动");
    await click("tab:2");
    await has("145 bpm");
    await has("69");
    console.log("backup offline pass");
    await ctx.setOffline(false);
    await p.evaluate(() => {
      localStorage.removeItem("training-calendar-v2");
      localStorage.setItem(
        "training-calendar-v1",
        JSON.stringify({
          "2026-12-21": { weight: "73", km: "7", mins: "42", status: "done" },
        }),
      );
    });
    await p.reload();
    await click("tab:2");
    await has("73");
    await has("6′00″");
    await click("tab:1");
    await click("adjust");
    await click("skip");
    await has("已取消");
    await click("adjust");
    await click("reset");
    await has("开始跟练");
    await click("adjust");
    console.log(await p.locator("dialog").innerText());
    await p.locator('[data-act^="swap:"]').first().click();
    await click("next");
    await has("2027年1月");
    await has("1月1日");
    assert.equal(
      await p.evaluate(
        () =>
          JSON.parse(localStorage.getItem("training-calendar-v2")).days[
            "2026-12-23"
          ].type,
      ),
      "strength",
    );
    const original = await p.evaluate(() =>
      localStorage.getItem("training-calendar-v2"),
    );
    await p.locator("[type=file]").setInputFiles({
      name: "broken.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"2026-02-30":{}}'),
    });
    await p.waitForTimeout(300);
    assert.equal(
      await p.evaluate(() => localStorage.getItem("training-calendar-v2")),
      original,
    );
    await click("tab:0");
    await p.clock.fastForward(15 * 3600000);
    await has("12月23日");
    await p.clock.fastForward(5 * 86400000);
    await p.reload();
    await has("12月28日");
    assert.deepEqual(await p.locator(".grid button small").allTextContents(), [
      "力量",
      "跑步",
      "力量",
      "跑步",
      "力量",
      "跑步",
      "力量",
    ]);
    await click("tab:3");
    await has("V2.1");
    await click("tab:0");
    await p.clock.fastForward(7 * 86400000);
    await has("1月4日");
    await has("跑走结合");
    await shot("final");
    console.log("daily rotation crosses month, year and week");
    console.log("legacy cancel swap year change corrupt backup midnight pass");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
