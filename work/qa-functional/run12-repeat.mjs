import { launch, attach, newRec, goto, sleep, BASE, log, initOnce, EVIDENCE } from './qa.mjs';
const browser = await launch();
const out = {};

async function finishMock(page, correctN, total = 50) {
  for (let i = 0; i < total; i++) {
    await page.evaluate((i) => {
      try {
        const q = session.currentQuestion;
        const c = q.correct;
        const letter = i < window.__correctN ? c : ['A', 'B', 'C', 'D'].find(l => l !== c);
        document.querySelector(`.option-btn[data-letter="${letter}"]`).click();
      } catch (e) { window.__err = String(e); }
    }, i);
    await sleep(240);
  }
  await page.waitForFunction(() => location.pathname.endsWith('results.html'), { timeout: 20000 });
  await page.waitForSelector('#filter-wrong', { timeout: 20000 });
  await sleep(600);
}

// ---------- finish mock twice in the same tab, back/forward, review incorrect ----------
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const rec = newRec(); attach(page, rec);
  await initOnce(page);
  await goto(page, BASE + 'pages/quiz.html?mode=mock'); await sleep(500);
  await page.evaluate((n) => { window.__correctN = n; }, 45);
  await finishMock(page, 45);
  const first = await page.evaluate(() => ({ hero: document.querySelector('#results-hero')?.innerText.replace(/\n/g, ' '), history: history.length, state: history.state }));
  // browser back to quiz from results
  await page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => {});
  await sleep(700);
  const backToQuiz = await page.evaluate(() => ({ url: location.href, title: document.title, count: document.querySelector('.quiz-count')?.textContent || null, hasSession: typeof session !== 'undefined', answers: typeof session !== 'undefined' ? session.answers.length : null }));
  await page.goForward({ waitUntil: 'networkidle2' }).catch(() => {});
  await sleep(800);
  const fwdToResults = await page.evaluate(() => ({ url: location.href, hero: document.querySelector('#results-hero')?.innerText?.replace(/\n/g, ' ').slice(0, 60) }));
  // second mock in same tab via retry
  await page.evaluate(() => { location.href = document.querySelector('#action-buttons a').getAttribute('href'); });
  await page.waitForFunction(() => location.pathname.endsWith('quiz.html')); await sleep(600);
  await page.evaluate((n) => { window.__correctN = n; }, 50);
  await finishMock(page, 50);
  const second = await page.evaluate(() => ({ hero: document.querySelector('#results-hero')?.innerText.replace(/\n/g, ' '), badge: document.querySelector('.pass-badge')?.textContent, actions: document.querySelector('#action-buttons')?.innerText.replace(/\n/g, ' | '), reviewBtn: document.querySelector('#btn-review-incorrect')?.textContent || null }));
  const sessions = await page.evaluate(() => JSON.parse(localStorage.getItem('clearway_uk')).sessions.map(s => ({ mode: s.mode, score: s.score, total: s.totalQuestions, passed: s.passed })));
  await page.screenshot({ path: `${EVIDENCE}/shots/results-100pct.png` });
  // dashboard reflects both
  await goto(page, BASE + 'pages/dashboard.html'); await sleep(500);
  const dash = await page.evaluate(() => ({
    summary: document.querySelector('#progress-summary')?.innerText.replace(/\s+/g, ' '),
    stats: document.querySelector('#overall-stats')?.innerText.replace(/\s+/g, ' '),
    sessions: document.querySelector('#sessions-list')?.innerText.replace(/\s+/g, ' ').slice(0, 260),
  }));
  out.twoRuns = { first, backToQuiz, fwdToResults, second, sessions, dash, errors: rec };
  await ctx.close();
}

// ---------- Review incorrect flow ----------
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const rec = newRec(); attach(page, rec);
  await initOnce(page);
  await goto(page, BASE + 'pages/quiz.html?mode=mock'); await sleep(500);
  await page.evaluate(() => { window.__correctN = 40; });
  await finishMock(page, 40);
  const res = await page.evaluate(() => ({ wrongBtn: document.querySelector('#btn-review-incorrect')?.textContent, reviewWrong: document.querySelectorAll('#review-list .review-incorrect').length }));
  await page.evaluate(() => document.querySelector('#btn-review-incorrect').click());
  await page.waitForFunction(() => location.pathname.endsWith('quiz.html')); await sleep(600);
  const quiz = await page.evaluate(() => ({ url: location.search, label: document.querySelector('#session-label')?.textContent, count: document.querySelector('.quiz-count')?.textContent, hint: !!document.querySelector('#btn-hint') }));
  await page.evaluate(() => { const c = session.currentQuestion.correct; document.querySelector(`.option-btn[data-letter="${['A','B','C','D'].find(l => l !== c)}"]`).click(); });
  await sleep(400);
  const afterWrong = await page.evaluate(() => ({ result: document.querySelector('#explanation-result')?.textContent, visible: document.querySelector('#explanation-panel')?.classList.contains('visible') }));
  out.reviewIncorrect = { res, quiz, afterWrong, errors: rec };
  await ctx.close();
}

// ---------- category practice results actions ----------
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const rec = newRec(); attach(page, rec);
  await initOnce(page);
  await goto(page, BASE + 'pages/quiz.html?category=attitude&count=3'); await sleep(500);
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => { const c = session.currentQuestion.correct; document.querySelector(`.option-btn[data-letter="${c}"]`).click(); });
    await sleep(300);
    const nxt = await page.$('#btn-next');
    if (nxt) { await page.evaluate(() => document.querySelector('#btn-next').click()); await sleep(300); }
  }
  await page.waitForFunction(() => location.pathname.endsWith('results.html'), { timeout: 15000 });
  await page.waitForSelector('#action-buttons a', { timeout: 15000 });
  await sleep(600);
  out.categoryResults = await page.evaluate(() => ({
    hero: document.querySelector('#results-hero')?.innerText.replace(/\n/g, ' '),
    actions: document.querySelector('#action-buttons')?.innerText.replace(/\n/g, ' | '),
    hrefs: [...document.querySelectorAll('#action-buttons a')].map(a => a.getAttribute('href')),
    mode: document.querySelector('#session-meta')?.innerText.replace(/\s+/g, ' '),
    noPassBadge: !document.querySelector('.pass-badge'),
    reviewCount: document.querySelectorAll('#review-list .review-item').length,
  }));
  // open all result action hrefs and check 200 + title
  const hrefs = await page.evaluate(() => [...document.querySelectorAll('#action-buttons a')].map(a => a.href));
  const checks = [];
  for (const h of hrefs) {
    const r = await fetch(h); checks.push({ url: h, status: r.status });
  }
  out.categoryResults.hrefStatuses = checks;
  out.categoryResults.errors = rec;
  await ctx.close();
}

// ---------- two tabs open at once ----------
{
  const ctx = await browser.createBrowserContext();
  const a = await ctx.newPage(); const b = await ctx.newPage();
  const ra = newRec(); attach(a, ra); const rb = newRec(); attach(b, rb);
  await initOnce(a);
  await goto(a, BASE + 'pages/quiz.html?category=alertness&count=5'); await sleep(400);
  await goto(b, BASE + 'pages/quiz.html?mode=mock'); await sleep(400);
  // answer 2 in A and 2 in B alternating
  const logA = [], logB = [];
  for (let i = 0; i < 2; i++) {
    logA.push(await a.evaluate(() => { const q = session.currentQuestion; document.querySelector(`.option-btn[data-letter="${q.correct}"]`).click(); return { id: q.id, idx: session.currentIndex }; }));
    await sleep(320);
    logB.push(await b.evaluate(() => { const q = session.currentQuestion; document.querySelector(`.option-btn[data-letter="${['A','B','C','D'].find(l => l !== q.correct)}"]`).click(); return { id: q.id, idx: session.currentIndex }; }));
    await sleep(320);
  }
  const stateA = await a.evaluate(() => ({ url: location.href, count: document.querySelector('.quiz-count')?.textContent, idx: session.currentIndex, answers: session.answers.length, label: document.querySelector('#session-label')?.textContent }));
  const stateB = await b.evaluate(() => ({ url: location.href, count: document.querySelector('.quiz-count')?.textContent, idx: session.currentIndex, answers: session.answers.length, label: document.querySelector('#session-label')?.textContent, timer: document.querySelector('#timer-display')?.textContent }));
  // finish A and check B unaffected
  for (let i = 0; i < 3; i++) {
    await a.evaluate(() => { const q = session.currentQuestion; document.querySelector(`.option-btn[data-letter="${q.correct}"]`).click(); });
    await sleep(320);
    const nxt = await a.$('#btn-next'); if (nxt) { await a.evaluate(() => document.querySelector('#btn-next').click()); await sleep(250); }
  }
  await a.waitForFunction(() => location.pathname.endsWith('results.html'), { timeout: 15000 }).catch(() => {});
  await sleep(600);
  const aFinal = await a.evaluate(() => ({ url: location.href, body: document.body.innerText.slice(0, 120).replace(/\n/g, ' | ') }));
  const bAfter = await b.evaluate(() => ({ url: location.href, count: document.querySelector('.quiz-count')?.textContent, answers: session.answers.length }));
  out.twoTabs = { logA, logB, stateA, stateB, aFinal, bAfter, errorsA: ra, errorsB: rb };
  await ctx.close();
}

// ---------- reload mid practice ----------
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const rec = newRec(); attach(page, rec);
  await initOnce(page);
  await goto(page, BASE + 'pages/quiz.html?category=attitude&count=5'); await sleep(400);
  await page.evaluate(() => { const q = session.currentQuestion; document.querySelector(`.option-btn[data-letter="${q.correct}"]`).click(); });
  await sleep(300);
  const before = await page.evaluate(() => ({ count: document.querySelector('.quiz-count')?.textContent, answers: session.answers.length }));
  await page.reload({ waitUntil: 'networkidle2' }); await sleep(600);
  const after = await page.evaluate(() => ({ count: document.querySelector('.quiz-count')?.textContent, answers: typeof session !== 'undefined' ? session.answers.length : null, id: session.currentQuestion.id }));
  out.reloadPractice = { before, after, errors: rec };
  await ctx.close();
}

log('12-repeat.json', out);
console.log(JSON.stringify(out, null, 2));
await browser.close();
