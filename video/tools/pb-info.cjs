const { chromium } = require("playwright-core");
const EXE = process.env.HOME + "/Library/Caches/ms-playwright/chromium-1254/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
(async () => {
  const b = await chromium.launch({ executablePath: EXE, headless: false, args: ["--window-size=1400,900"] });
  const p = await b.newPage();
  for (const u of process.argv.slice(2)) {
    const mp3 = new Set();
    p.on("request", (r) => { if (/\.mp3/.test(r.url())) mp3.add(r.url()); });
    await p.goto(u, { waitUntil: "domcontentloaded" }); await p.waitForTimeout(5000);
    const info = await p.evaluate(() => {
      const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent).join(" ");
      const html = document.documentElement.innerHTML;
      const m = html.match(/https:\/\/cdn\.pixabay\.com\/(?:download\/)?audio\/[^"'\s\\]+\.mp3[^"'\s\\]*/g) || [];
      const author = (document.querySelector('a[href*="/users/"]') || {}).innerText || "";
      return { title: document.title, author: author.trim().split("\n")[0], mp3: [...new Set(m)].slice(0, 3), ld: ld.slice(0, 600) };
    });
    console.log(JSON.stringify({ u, ...info, req: [...mp3].slice(0, 3) }));
  }
  await b.close();
})();
