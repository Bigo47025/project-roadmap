// Takes README screenshots with headless Chrome: node tests/shots.js [baseUrl]
const puppeteer = require("puppeteer-core");
const fs = require("fs");
const path = require("path");
const base = process.argv[2] || "http://127.0.0.1:8821/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const docs = path.resolve(__dirname, "../docs");
fs.mkdirSync(docs, { recursive: true });

(async () => {
  const b = await puppeteer.launch({
    executablePath: process.env.CHROME || "/usr/bin/google-chrome",
    headless: "new",
    args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars"]
  });
  const p = await b.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
  await p.setViewport({ width: 1280, height: 1400, deviceScaleFactor: 1 });
  const res = await p.goto(base, { waitUntil: "networkidle0", timeout: 45000 });
  await sleep(1200);
  if (!res || res.status() !== 200) throw new Error("status " + (res && res.status()));
  const title = await p.title();
  if (!/Project Roadmap/.test(title)) throw new Error("bad title " + title);
  const cards = await p.$$eval(".card, .p-card", (els) => els.length);
  if (cards < 5) throw new Error("expected project cards, got " + cards);
  await p.screenshot({ path: path.join(docs, "roadmap.png"), fullPage: true });
  const art = await p.$('button[data-filter="Art"]');
  if (art) { await art.click(); await sleep(400); }
  await p.screenshot({ path: path.join(docs, "art-filter.png"), fullPage: true });
  const all = await p.$('button[data-filter="All"]');
  if (all) await all.click();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(base, { waitUntil: "networkidle0", timeout: 45000 });
  await sleep(800);
  await p.screenshot({ path: path.join(docs, "mobile.png"), fullPage: true });
  await b.close();
  if (errors.length) {
    console.error("CONSOLE ERRORS:\n" + errors.join("\n"));
    process.exit(2);
  }
  console.log("roadmap shots ok, cards:", cards);
})().catch((e) => { console.error(e); process.exit(1); });
