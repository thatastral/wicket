const { chromium } = require("playwright-core");
const EXE = process.env.HOME + "/Library/Caches/ms-playwright/chromium-1254/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
(async () => {
  const b = await chromium.launch({ executablePath: EXE, headless: false, args: ["--window-size=1400,900"] });
  const p = await b.newPage();
  const out = [];
  for (const q of process.argv.slice(2)) {
    await p.goto("https://pixabay.com/music/search/" + encodeURIComponent(q) + "/", { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(6000);
    const rows = await p.evaluate(() => [...document.querySelectorAll('a[href*="/music/"]')].map(a => ({ href: a.href, text: a.innerText.trim().slice(0, 80) })).filter(r => /-\d+\/$/.test(r.href)));
    const seen = new Set(); for (const r of rows) if (!seen.has(r.href)) { seen.add(r.href); out.push(q + " | " + r.text.replace(/\n/g, " / ") + " | " + r.href); }
    if (!rows.length) out.push(q + " | (none) " + (await p.title()));
  }
  console.log(out.join("\n")); await b.close();
})();
