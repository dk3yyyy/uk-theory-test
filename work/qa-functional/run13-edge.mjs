import { launch, attach, newRec, goto, sleep, BASE, log, initOnce, EVIDENCE } from './qa.mjs';
const browser = await launch();
const out = {};

// (a) category retry loses category
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const rec = newRec(); attach(page, rec);
  await initOnce(page);
  await goto(page, BASE + 'pages/quiz.html?category=documents&count=4'); await sleep(400);
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => { const q = session.currentQuestion; document.querySelector(`.option-btn[data-letter="${q.correct}"]`).click(); });
    await sleep(280);
    await page.evaluate(() => document.querySelector('#btn-next')?.click());
    await sleep(280);
  }
  await page.waitForFunction(() => location.pathname.endsWith('results.html'), { timeout: 15000 });
  await page.waitForSelector('#action-buttons a', { timeout: 15000 }); await sleep(500);
  const res = await page.evaluate(() => ({ retryHref: document.querySelector('#action-buttons a').getAttribute('href'), sessionStorageKeys: Object.keys(JSON.parse(sessionStorage.getItem('clearway_last_session') || '{}')), mode: JSON.parse(sessionStorage.getItem('clearway_last_session') || '{}').mode, categories: JSON.parse(sessionStorage.getItem('clearway_last_session') || '{}').categories }));
  await page.evaluate(() => document.querySelector('#action-buttons a').click());
  await page.waitForFunction(() => location.pathname.endsWith('quiz.html')); await sleep(700);
  const retry = await page.evaluate(() => ({ url: location.search, label: document.querySelector('#session-label')?.textContent, count: document.querySelector('.quiz-count')?.textContent, total: session.questions.length, categories: [...new Set(session.questions.map(q => q.category))], ids: session.questions.slice(0, 5).map(q => q.id) }));
  out.categoryRetry = { res, retry, errors: rec };
  await ctx.close();
}

// (b) question with empty hcRule: wrong answer feedback
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const rec = newRec(); attach(page, rec);
  await initOnce(page, { progress: {}, bookmarks: ['Q061', 'Q185'], settings: { darkMode: false, autoAdvance: false, timerEnabled: true }, sessions: [] });
  await goto(page, BASE + 'pages/quiz.html?mode=bookmarks'); await sleep(500);
  const steps = [];
  for (let n = 0; n < 2; n++) {
    await page.evaluate(() => { const q = session.currentQuestion; document.querySelector(`.option-btn[data-letter="${['A','B','C','D'].find(l => l !== q.correct)}"]`).click(); });
    await sleep(400);
    steps.push(await page.evaluate(() => ({
      qid: session.currentQuestion.id, hcRule: session.currentQuestion.hcRule, label: document.querySelector('#session-label')?.textContent,
      explanation: !!document.querySelector('.explanation-text')?.textContent,
      hcBlock: !!document.querySelector('.hc-rule'), hcText: document.querySelector('.hc-rule')?.innerText || null, hcLink: document.querySelector('.hc-rule a')?.getAttribute('href') || null,
    })));
    await page.evaluate(() => document.querySelector('#btn-next')?.click()); await sleep(300);
  }
  out.missingCitation = { steps, errors: rec };
  await ctx.close();
}

// (c) timer expiry
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const rec = newRec(); attach(page, rec);
  await initOnce(page);
  await goto(page, BASE + 'pages/quiz.html?mode=mock'); await sleep(400);
  await page.evaluate(() => { const q = session.currentQuestion; document.querySelector(`.option-btn[data-letter="${q.correct}"]`).click(); });
  await sleep(300);
  await page.evaluate(() => { session.timeRemaining = 3; });
  await sleep(5000);
  const url = page.url();
  const res = await page.evaluate(() => ({ url: location.href, score: document.querySelector('#results-hero')?.innerText?.replace(/\n/g, ' ') || document.body.innerText.slice(0, 120) }));
  out.timerExpiry = { url, res, errors: rec };
  await ctx.close();
}

// (d) mobile deep link + chip
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844 });
  const rec = newRec(); attach(page, rec);
  await initOnce(page);
  await goto(page, BASE + 'pages/highway-code.html#rule-211'); await sleep(2200);
  const deep = await page.evaluate(() => {
    const el = document.getElementById('rule-211'); const r = el.getBoundingClientRect();
    const nav = document.querySelector('.nav').getBoundingClientRect(); const search = document.querySelector('.hc-search').getBoundingClientRect();
    return { ruleTop: Math.round(r.top), navBottom: Math.round(nav.bottom), searchBottom: Math.round(search.bottom), visible: r.top < innerHeight, scrollY: Math.round(scrollY) };
  });
  await page.screenshot({ path: `${EVIDENCE}/shots/hc-390-deeplink-211.png` });
  await goto(page, BASE + 'pages/highway-code.html'); await sleep(600);
  await page.evaluate(() => document.querySelectorAll('#hc-jump button')[8].click());
  await sleep(3500);
  const chip = await page.evaluate(() => { const sec = document.querySelectorAll('.hc-section')[8]; const h = sec.querySelector('h2').getBoundingClientRect(); const search = document.querySelector('.hc-search').getBoundingClientRect(); return { title: sec.querySelector('h2').textContent, h2Top: Math.round(h.top), h2Bottom: Math.round(h.bottom), searchBottom: Math.round(search.bottom), hidden: h.bottom < search.bottom }; });
  await page.screenshot({ path: `${EVIDENCE}/shots/hc-390-chip.png` });
  out.mobileHighway = { deep, chip, errors: rec };
  await ctx.close();
}

// (e) search ranking 211
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const rec = newRec(); attach(page, rec);
  await initOnce(page);
  await goto(page, BASE + 'pages/highway-code.html'); await sleep(500);
  await page.evaluate(() => { const el = document.querySelector('#hc-q'); el.value = '211'; el.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(400);
  const search = await page.evaluate(() => [...document.querySelectorAll('.hc-rule')].map(a => ({ num: a.querySelector('.hc-rule-num').textContent, mentions211: /211/.test(a.querySelector('.hc-rule-num')?.textContent || '') ? 'exact' : 'mentions' })));
  const why = await page.evaluate(() => { const r = [...document.querySelectorAll('.hc-rule')].find(a => a.querySelector('.hc-rule-num').textContent === 'Rule 163'); return r?.innerText.replace(/\s+/g, ' ').slice(0, 300); });
  out.searchRanking = { results: search, rule163Text: why, errors: rec };
  await ctx.close();
}

// (f) hazard start again resets
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const rec = newRec(); attach(page, rec);
  await initOnce(page);
  await goto(page, BASE + 'pages/hazard.html'); await sleep(400);
  // simulate quickly by evaluating start; use page state machine: click start, 6 clicks, then force shorter time via direct call? Skip long wait: inspect reset after btn-restart
  await page.evaluate(() => document.querySelector('#ov-btn').click()); await sleep(300);
  for (let i = 0; i < 6; i++) { await page.evaluate(() => document.querySelector('#stage').click()); await sleep(30); }
  const hud1 = await page.evaluate(() => ({ clicks: document.querySelector('#hud-clicks').textContent, clip: document.querySelector('#hud-clip').textContent }));
  await page.evaluate(() => document.querySelector('#btn-restart').click()); await sleep(300);
  const afterRestart = await page.evaluate(() => ({ clicks: document.querySelector('#hud-clicks').textContent, clip: document.querySelector('#hud-clip').textContent, title: document.querySelector('#ov-title').textContent, overlayHidden: document.querySelector('#overlay').classList.contains('hidden'), state: (typeof state !== 'undefined' ? state : null) }));
  out.hazardRestart = { hud1, afterRestart, errors: rec };
  await ctx.close();
}

log('13-edge.json', out);
console.log(JSON.stringify(out, null, 2));
await browser.close();
