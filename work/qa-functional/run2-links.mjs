import { launch, attach, newRec, goto, sleep, BASE, log } from './qa.mjs';

const PAGES = ['', 'pages/categories.html', 'pages/quiz.html?category=alertness&count=5', 'pages/quiz.html?mode=mock', 'pages/results.html', 'pages/dashboard.html', 'pages/hazard.html', 'pages/highway-code.html'];

const browser = await launch();
const page = await browser.newPage();
const linksPerPage = {};
const all = new Map();
for (const p of PAGES) {
  await goto(page, BASE + p);
  await sleep(400);
  const hrefs = await page.evaluate(() => Array.from(document.querySelectorAll('a[href], link[href], script[src], img[src], source[src]')).map(e => ({
    tag: e.tagName, raw: e.getAttribute('href') || e.getAttribute('src'), text: (e.innerText || '').trim().slice(0, 50),
  })));
  const resolved = [];
  for (const h of hrefs) {
    let abs;
    try { abs = new URL(h.raw, BASE + p).href; } catch { continue; }
    if (!abs.startsWith('https://dk3yyyy.github.io/')) continue;
    resolved.push({ ...h, abs });
    if (!all.has(abs)) all.set(abs, []);
    all.get(abs).push(p || 'home');
  }
  const uniq = [...new Map(resolved.map(r => [r.abs, r])).values()];
  const checks = [];
  for (const r of uniq) {
    try {
      const res = await fetch(r.abs, { method: 'GET' });
      checks.push({ url: r.abs, raw: r.raw, text: r.text, status: res.status });
    } catch (e) { checks.push({ url: r.abs, raw: r.raw, status: 'ERR ' + e.message }); }
  }
  linksPerPage[p || 'home'] = checks;
}
await browser.close();
const summary = {};
for (const [p, checks] of Object.entries(linksPerPage)) {
  summary[p] = { total: checks.length, bad: checks.filter(c => c.status !== 200) };
}
console.log(JSON.stringify(summary, null, 2));
console.log('UNIQUE INTERNAL URLS:', all.size);
log('02-links.json', { summary, all: [...all.entries()].map(([u, from]) => ({ url: u, from: [...new Set(from)] })) });
