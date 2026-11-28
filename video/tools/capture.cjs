// Records 1080p takes of the live Wicket scenes for the launch film.
const { chromium } = require("playwright-core");
const path = require("path");
const OUT = path.resolve(__dirname, "../inputs/footage");
const fs = require("fs");
const BASE = process.env.BASE || "http://localhost:3100";
const EXE = process.env.HOME + "/Library/Caches/ms-playwright/chromium-1254/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function take(name, fn) {
  const browser = await chromium.launch({
    executablePath: EXE,
    headless: false,
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required", "--window-size=1920,1080", "--hide-scrollbars"],
  });
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    recordVideo: { dir: path.join(OUT, name), size: { width: 1920, height: 1080 } },
  });
  await ctx.addInitScript(() => localStorage.setItem("wicket:sound", "off"));
  await ctx.addInitScript(() => {
    const st = document.createElement("style");
    st.textContent = "nextjs-portal{display:none!important}";
    document.documentElement.appendChild(st);
  });
  const page = await ctx.newPage();
  const t0 = Date.now();
  const marks = [];
  const mark = (label) => marks.push([label, ((Date.now() - t0) / 1000).toFixed(2)]);
  try {
    await fn(page, mark);
  } finally {
    await ctx.close();
    await browser.close();
    console.log(name, JSON.stringify(marks));
  }
}

const hideUI = (page, css) => page.addStyleTag({ content: css });

(async () => {
  const only = process.argv[2];
  if (!only || only === "door") await take("door", async (page, mark) => {
    await page.goto(`${BASE}/preview/door`);
    await hideUI(page, `main > :not(.gate-weave){display:none!important}`);
    await page.waitForSelector("canvas", { timeout: 30000 });
    await wait(4000); mark("scene-ready");
    await wait(9000); mark("knock");
    await page.keyboard.press("k");
    await wait(4500); mark("end");
  });
  if (!only || only === "doorui") await take("doorui", async (page, mark) => {
    await page.goto(`${BASE}/preview/door`);
    await page.waitForSelector("canvas", { timeout: 30000 });
    await wait(1500); mark("start");
    await wait(7000); mark("knock");
    await page.keyboard.press("k");
    await wait(3500); mark("end");
  });
  if (!only || only === "office") await take("office", async (page, mark) => {
    await page.goto(`${BASE}/preview/office`);
    await hideUI(page, `main > div.fixed{opacity:0!important}`);
    await page.waitForSelector("canvas", { timeout: 30000 });
    const click = (label) => page.evaluate((l) => [...document.querySelectorAll("main > div.fixed button")].find((b) => b.textContent === l)?.click(), label);
    await click("arrive"); await wait(5000); mark("arrive");
    await click("seat"); await click("idle"); await wait(4500); mark("seat");
    await click("listening"); await click("lean"); await wait(4500); mark("lean-listening");
    await click("asking"); await click("challenge"); await wait(4500); mark("challenge-asking");
    await click("reading"); await click("desk"); await wait(3000); mark("desk-reading");
    await click("stamping"); await click("slam"); await wait(2500); mark("slam");
    await click("pleased"); await click("seat"); await wait(4000); mark("pleased");
  });
  if (only === "journey") await take("journey", async (page, mark) => {
    await page.goto(`${BASE}/w/demo`);
    await page.waitForSelector("canvas", { timeout: 30000 });
    await wait(3500); mark("door");
    await page.keyboard.press("k"); mark("knock");
    await wait(4500); mark("office");
    const by = (re) => page.getByRole("button", { name: re }).first();
    await page.getByLabel("Your name").fill("Sam Okafor"); await wait(500);
    await page.getByLabel("Where replies go").fill("sam@lanternfish.dev"); await wait(700);
    await by(/take a seat/i).click(); mark("seat");
    await wait(2500);
    await by(/start speaking/i).click(); mark("recording");
    await wait(5000);
    await by(/^stop/i).click(); mark("stopped");
    await wait(1200);
    const send = page.getByRole("button", { name: /hand it over|make my case|send|deliver/i }).first();
    if (await send.count()) { await send.click(); mark("sent"); }
    await page.getByText(/one question from the keeper/i).first().waitFor({ timeout: 20000 }).catch(() => {});
    mark("challenge"); await wait(3500);
    const write = page.getByRole("button", { name: /write it down|rather write/i }).first();
    if (await write.count()) await write.click();
    const ans = page.getByLabel("Your answer, written");
    if (await ans.count()) { await ans.pressSequentially("Fifteen minutes on whether to trace every tool call, before we launch.", { delay: 28 }); }
    await wait(600);
    await by(/give my answer/i).click().catch(() => {}); mark("answered");
    await wait(9000); mark("verdict");
    await wait(3000);
  });
})();
