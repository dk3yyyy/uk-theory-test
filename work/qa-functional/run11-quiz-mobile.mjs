import { launch, attach, newRec, goto, sleep, BASE, log, initOnce, EVIDENCE } from './qa.mjs';
const browser = await launch();
const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
await page.setViewport({ width: 390, height: 844 });
const rec = newRec(); attach(page, rec);
await initOnce(page);
await goto(page, BASE + 'pages/quiz.html?category=alertness&count=5');
await sleep(500);
const out = {};
out.atTop = await page.evaluate(() => {
  const g = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), h: Math.round(r.height) }; };
  return { nav: g('.nav'), sticky: g('.sticky-progress'), label: g('.quiz-top-bar'), container: g('.container'), sessionLabel: g('#session-label'), quit: g('#btn-quit'), card: g('.question-card') };
});
await page.evaluate(() => window.scrollTo(0, 400));
await sleep(500);
out.scrolled = await page.evaluate(() => {
  const g = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) }; };
  return { scrollY: Math.round(scrollY), nav: g('.nav'), sticky: g('.sticky-progress'), labelBar: g('.quiz-top-bar'), header: g('.quiz-header'), qtext: g('.question-text') };
});
await page.screenshot({ path: `${EVIDENCE}/shots/layout-390-quiz-scrolled.png` });
out.errors = rec;
log('11-quiz-mobile.json', out);
console.log(JSON.stringify(out, null, 2));
await browser.close();
