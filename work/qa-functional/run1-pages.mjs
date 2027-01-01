import { launch, attach, newRec, goto, sleep, BASE, log, EVIDENCE } from './qa.mjs';

const PAGES = [
  ['home', ''],
  ['categories', 'pages/categories.html'],
  ['quiz-practice', 'pages/quiz.html?category=alertness&count=5'],
  ['quiz-mock', 'pages/quiz.html?mode=mock'],
  ['results', 'pages/results.html'],
  ['dashboard', 'pages/dashboard.html'],
  ['hazard', 'pages/hazard.html'],
  ['highway-code', 'pages/highway-code.html'],
];

const browser = await launch();
const out = {};
for (const [name, p] of PAGES) {
  const page = await browser.newPage();
  const rec = newRec();
  attach(page, rec);
  let status = null;
  try { status = await goto(page, BASE + p); } catch (e) { rec.navError = String(e); }
  await sleep(800);
  rec.status = status;
  rec.title = await page.title();
  rec.h1 = await page.evaluate(() => (document.querySelector('h1')?.innerText || '').trim());
  rec.bodyLen = await page.evaluate(() => document.body.innerText.length);
  rec.metrics = await page.evaluate(() => ({ vw: innerWidth, sw: document.documentElement.scrollWidth }));
  out[name] = rec;
  await page.close();
}
await browser.close();
console.log(JSON.stringify(out, null, 2));
log('01-page-loads.json', out);
