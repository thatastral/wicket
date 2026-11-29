// Records the real demo flow (door -> knock -> typed plea -> Keeper's question -> proof + answer -> ruling)
// at 1920x1080 for the launch film. Output: cache-c/flow/<file>.webm + marks.json (seconds from video start).
const { chromium } = require("playwright-core");
const path = require("path"), fs = require("fs");
const OUT = path.resolve(__dirname, "../cache-c/flow");
const URL = process.env.URL || "https://wicket-b63id.sprites.app/w/demo";
const EXE = process.env.HOME + "/Library/Caches/ms-playwright/chromium-1254/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: EXE, headless: process.env.HEADED ? false : true,
    args: ["--window-size=1920,1080", "--hide-scrollbars", "--use-angle=metal", "--enable-gpu-rasterization", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, recordVideo: { dir: OUT, size: { width: 1920, height: 1080 } } });
  await ctx.addInitScript(() => {
    try { localStorage.setItem("wicket:sound", "off"); } catch {}
    const st = document.createElement("style");
    st.textContent = "nextjs-portal{display:none!important} #__cur{position:fixed;left:0;top:0;width:26px;height:26px;z-index:2147483647;pointer-events:none;transform:translate(-3px,-2px);filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}";
    document.documentElement.appendChild(st);
    addEventListener("DOMContentLoaded", () => {
      const c = document.createElement("div"); c.id = "__cur";
      c.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M3 2l7.5 19 2.6-7.6L21 11z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      document.body.appendChild(c);
      addEventListener("mousemove", (e) => { c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px"; }, true);
    });
  });
  const page = await ctx.newPage();
  const t0 = Date.now(); const marks = {};
  const mark = (k) => { marks[k] = +((Date.now() - t0) / 1000).toFixed(2); console.log(k, marks[k]); };
  let mx = 960, my = 700;
  const glide = async (loc) => {
    await loc.waitFor({ state: "visible", timeout: 90000 });
    const b = await loc.boundingBox();
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    const steps = 40;
    for (let i = 1; i <= steps; i++) { const p = i / steps, e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      await page.mouse.move(mx + (x - mx) * e, my + (y - my) * e); await wait(14); }
    mx = x; my = y; await wait(180);
  };
  const click = async (loc) => { await glide(loc); await page.mouse.down(); await wait(90); await page.mouse.up(); };
  const typeIn = async (loc, text, d = 55) => { await click(loc); await wait(250); for (const ch of text) { await page.keyboard.type(ch); await wait(d + Math.random() * 45 + (/[ ,.]/.test(ch) ? 40 : 0)); } };
  try {
    await page.goto(URL, { waitUntil: "domcontentloaded" });
    await page.mouse.move(mx, my);
    await page.waitForSelector("canvas", { timeout: 60000 });
    await wait(3500); mark("door");
    await wait(2500);
    await click(page.getByRole("button", { name: /^\s*Knock/i }).first()); mark("knock");
    await wait(1500);
    await typeIn(page.locator("#name"), "Sam Okafor"); await wait(300);
    await typeIn(page.locator("#email"), "sam@example.com"); await wait(500);
    mark("form-filled");
    await click(page.getByRole("button", { name: /Continue/i })); mark("continue");
    await wait(1800);
    await click(page.getByRole("button", { name: /Type it instead/i }).first()); mark("type-instead");
    await wait(400);
    await typeIn(page.getByLabel("Your case, written"), "I'm Sam. I build an open-source debugger for AI agents and want 15 minutes of Halloway's advice on tracing.", 38);
    mark("plea-typed"); await wait(600);
    await click(page.getByRole("button", { name: /Submit my case/i })); mark("submit");
    await page.locator("h2", { hasText: "“" }).first().waitFor({ timeout: 120000 }); mark("question");
    await wait(3500);
    const ti = page.getByRole("button", { name: /Type it instead/i }).first();
    if (await ti.count()) { await click(ti); await wait(400); }
    await typeIn(page.getByLabel("Your answer, written"), "A sampling plan for long agent runs. I'd ship it in v0.3 and credit her.", 38);
    await wait(300);
    await typeIn(page.locator("#proof"), "lumen-archive.com/pilot", 50); mark("answer-typed");
    await wait(600);
    await click(page.getByRole("button", { name: /Give my answer/i })); mark("send");
    await page.locator("[aria-label*=\"score\" i], h2:has-text('Case'), :text-matches('Access granted|turned away|Case cleared','i')").first().waitFor({ timeout: 150000 }); mark("ruling");
    await wait(7000); mark("end");
  } catch (e) { console.error("FAILED", e.message); await page.screenshot({ path: path.join(OUT, "fail.png") }); mark("fail"); }
  finally {
    const v = page.video(); await ctx.close(); await browser.close();
    const f = await v.path(); fs.renameSync(f, path.join(OUT, "flow.webm"));
    fs.writeFileSync(path.join(OUT, "marks.json"), JSON.stringify(marks, null, 1));
  }
})();
