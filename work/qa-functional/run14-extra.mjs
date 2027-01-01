import { launch, attach, newRec, goto, sleep, BASE, log, initOnce, EVIDENCE } from './qa.mjs';
const browser = await launch();
const out = {};

async function finishMock(page, correctN, total = 50) {
  for (let i = 0; i < total; i++) {
    await page.evaluate((i) => {
      const q = session.currentQuestion;
      const letter = i < window.__correctN ? q.correct : ['A', 'B', 'C', 'D'].find(l => l !== q.correct);
      document.querySelector(`.option-btn[data-letter="${letter}"]`).click();
    }, i);
    await sleep(230);
  }
  await page.waitForFunction(() => location.pathname.endsWith('results.html'), { timeout: 20000 });
  await page.waitForSelector('#filter-wrong', { timeout: 20000 }); await sleep(500);
}

// review mode completion -> results label
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const rec = newRec(); attach(page, rec);
  await initOnce(page);
  await goto(page, BASE + 'pages/quiz.html?mode=mock'); await sleep(400);
  await page.evaluate(() => { window.__correctN = 45; });
  await finishMock(page, 45);
  await page.evaluate(() => document.querySelector('#btn-review-incorrect').click());
  await page.waitForFunction(() => location.pathname.endsWith('quiz.html')); await sleep(600);
  const qcount = await page.evaluate(() => session.questions.length);
  for (let i = 0; i < qcount; i++) {
    await page.evaluate(() => { const q = session.currentQuestion; document.querySelector(`.option-btn[data-letter="${q.correct}"]`).click(); });
    await sleep(300);
    await page.evaluate(() => document.querySelector('#btn-next')?.click());
    await sleep(300);
  }
  await page.waitForFunction(() => location.pathname.endsWith('results.html'), { timeout: 15000 });
  await page.waitForSelector('#action-buttons a', { timeout: 15000 }); await sleep(500);
  out.reviewFinish = await page.evaluate(() => ({
    hero: document.querySelector('#results-hero')?.innerText.replace(/\n/g, ' '),
    meta: document.querySelector('#session-meta')?.innerText.replace(/\s+/g, ' '),
    actions: document.querySelector('#action-buttons')?.innerText.replace(/\n/g, ' | '),
    hrefs: [...document.querySelectorAll('#action-buttons a')].map(a => a.getAttribute('href')),
  }));
  out.reviewFinish.errors = rec;
  await ctx.close();
}

// gutters at 390
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844 });
  await initOnce(page);
  const res = {};
  for (const [name, path] of [['categories', 'pages/categories.html'], ['dashboard', 'pages/dashboard.html'], ['quiz', 'pages/quiz.html?category=alertness&count=5']]) {
    await goto(page, BASE + path); await sleep(400);
    res[name] = await page.evaluate(() => {
      const h1 = document.querySelector('h1'); const q = document.querySelector('.question-card'); const top = document.querySelector('.quiz-top-bar'); const cat = document.querySelector('.card, .category-card');
      const r = e => e ? { left: Math.round(e.getBoundingClientRect().left), right: Math.round(e.getBoundingClientRect().right) } : null;
      return { h1: h1 ? r(h1) : null, card: r(q), topBar: r(top), firstCard: r(cat) };
    });
  }
  out.gutters = res;
  await ctx.close();
}

// images referenced by questions + signs
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await initOnce(page);
  await goto(page, BASE + 'pages/quiz.html?category=alertness&count=5'); await sleep(400);
  const imgs = await page.evaluate(() => [...new Set(QUESTIONS.filter(q => q.image).map(q => q.image))]);
  const results = [];
  for (const src of imgs) {
    const r = await fetch(BASE + src); results.push({ src, status: r.status });
  }
  out.images = { count: imgs.length, bad: results.filter(r => r.status !== 200), statuses: [...new Set(results.map(r => r.status))] };
  await ctx.close();
}

log('14-extra.json', out);
console.log(JSON.stringify(out, null, 2));
await browser.close();
