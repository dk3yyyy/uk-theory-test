import { launch, attach, newRec, goto, sleep, BASE, log, initOnce, EVIDENCE } from './qa.mjs';
const browser = await launch();
const out = {};

async function audit(page, label) {
  return page.evaluate((label) => {
    const vw = document.documentElement.clientWidth;
    const doc = document.documentElement;
    const bad = [];
    const clipped = [];
    const skip = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'LINK', 'META', 'HEAD', 'TITLE']);
    for (const el of document.querySelectorAll('body *')) {
      if (skip.has(el.tagName)) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right > vw + 1 || r.left < -1) {
        const inScrollable = el.closest('.nav-links, .table-wrap, [style*="overflow-x"]');
        bad.push({ tag: el.tagName, cls: String(el.className || '').slice(0, 70), left: Math.round(r.left), right: Math.round(r.right), inScrollable: !!inScrollable, text: (el.innerText || '').trim().slice(0, 50) });
      }
      if (el.children.length === 0 && el.innerText && el.innerText.trim() && el.scrollWidth > el.clientWidth + 2 && ['hidden', 'clip'].includes(cs.overflowX)) {
        clipped.push({ tag: el.tagName, cls: String(el.className || '').slice(0, 60), sw: el.scrollWidth, cw: el.clientWidth, text: el.innerText.trim().slice(0, 60) });
      }
    }
    const nav = document.querySelector('.nav');
    const navR = nav?.getBoundingClientRect();
    return {
      label, vw, docScrollWidth: doc.scrollWidth, bodyScrollWidth: document.body.scrollWidth,
      hOverflow: doc.scrollWidth - vw, offRightCount: bad.length, offRight: bad.slice(0, 12),
      clippedCount: clipped.length, clipped: clipped.slice(0, 10),
      navHeight: navR ? Math.round(navR.height) : null, navVar: getComputedStyle(doc).getPropertyValue('--nav-h') || getComputedStyle(doc).getPropertyValue('--nav-height'),
      stickyProgressTop: document.querySelector('.sticky-progress') ? Math.round(document.querySelector('.sticky-progress').getBoundingClientRect().top + scrollY) : null,
    };
  }, label);
}

for (const [name, viewport] of [['1280', { width: 1280, height: 900 }], ['390', { width: 390, height: 844 }]]) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport(viewport);
  const rec = newRec(); attach(page, rec);
  await initOnce(page, { progress: { alertness: { attempted: 20, correct: 7, lastAttempted: new Date().toISOString() }, 'motorway-rules': { attempted: 20, correct: 16, lastAttempted: new Date().toISOString() } }, bookmarks: ['Q001', 'Q063'], settings: { darkMode: false, autoAdvance: false, timerEnabled: true }, sessions: [{ date: new Date().toISOString(), score: 43, totalQuestions: 50, categories: ['alertness'], timeTaken: 1200, mode: 'mock', answers: [], passed: true }, { date: new Date().toISOString(), score: 14, totalQuestions: 20, categories: ['alertness'], timeTaken: 300, mode: 'category', answers: [], passed: null }] });
  const res = {};

  // home
  await goto(page, BASE); await sleep(500);
  res.home = await audit(page, 'home'); await page.screenshot({ path: `${EVIDENCE}/shots/layout-${name}-home.png`, fullPage: false });
  // categories
  await goto(page, BASE + 'pages/categories.html'); await sleep(400);
  res.categories = await audit(page, 'categories'); await page.screenshot({ path: `${EVIDENCE}/shots/layout-${name}-categories.png` });
  // quiz practice with explanation open
  await goto(page, BASE + 'pages/quiz.html?category=alertness&count=5'); await sleep(500);
  res.quizPracticeBefore = await audit(page, 'quiz practice question');
  await page.evaluate(() => document.querySelector('#btn-hint')?.click()); await sleep(150);
  await page.evaluate(() => { const c = session.currentQuestion.correct; const wrong = ['A','B','C','D'].find(l => l !== c); document.querySelector(`.option-btn[data-letter="${wrong}"]`).click(); });
  await sleep(500);
  res.quizPracticeAfter = await audit(page, 'quiz practice answer shown');
  await page.screenshot({ path: `${EVIDENCE}/shots/layout-${name}-quiz-practice.png`, fullPage: false });
  // quiz mock
  await goto(page, BASE + 'pages/quiz.html?mode=mock'); await sleep(500);
  res.quizMock = await audit(page, 'quiz mock');
  await page.screenshot({ path: `${EVIDENCE}/shots/layout-${name}-quiz-mock.png` });
  // dashboard
  await goto(page, BASE + 'pages/dashboard.html'); await sleep(500);
  res.dashboard = await audit(page, 'dashboard'); await page.screenshot({ path: `${EVIDENCE}/shots/layout-${name}-dashboard.png` });
  // hazard
  await goto(page, BASE + 'pages/hazard.html'); await sleep(500);
  res.hazard = await audit(page, 'hazard'); await page.screenshot({ path: `${EVIDENCE}/shots/layout-${name}-hazard.png` });
  // href
  await goto(page, BASE + 'pages/highway-code.html'); await sleep(600);
  res.highway = await audit(page, 'highway-code');
  await page.screenshot({ path: `${EVIDENCE}/shots/layout-${name}-highway.png`, fullPage: false });
  // results via a quick mock
  await goto(page, BASE + 'pages/quiz.html?mode=mock'); await sleep(500);
  for (let i = 0; i < 50; i++) {
    await page.evaluate(() => { const c = session.currentQuestion.correct; document.querySelector(`.option-btn[data-letter="${c}"]`).click(); });
    await sleep(210);
  }
  await page.waitForFunction(() => location.pathname.endsWith('results.html'), { timeout: 20000 });
  await page.waitForSelector('.review-item', { timeout: 20000 });
  await sleep(600);
  res.results = await audit(page, 'results'); await page.screenshot({ path: `${EVIDENCE}/shots/layout-${name}-results.png`, fullPage: false });

  res.errors = rec;
  out[name] = res;
  await ctx.close();
}
log('10-layout.json', out);
console.log(JSON.stringify(out, null, 2));
await browser.close();
