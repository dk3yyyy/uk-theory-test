import { launch, attach, newRec, goto, sleep, BASE, log, initOnce } from './qa.mjs';
const browser = await launch();
const ctx = await browser.createBrowserContext();
const page = await ctx.newPage();
const rec = newRec(); attach(page, rec);
await initOnce(page);
await goto(page, BASE + 'pages/quiz.html?mode=mock'); await sleep(400);
await page.evaluate(() => { const q = session.currentQuestion; document.querySelector(`.option-btn[data-letter="${q.correct}"]`).click(); });
await sleep(300);
const before = await page.evaluate(() => { session.timeRemaining = 100; return { timer: document.querySelector('#timer-display').textContent, remaining: session.timeRemaining, answers: session.answers.length, idx: session.currentIndex }; });
await page.reload({ waitUntil: 'networkidle2' }); await sleep(900);
const after = await page.evaluate(() => ({ timer: document.querySelector('#timer-display').textContent, remaining: session.timeRemaining, answers: session.answers.length, idx: session.currentIndex, count: document.querySelector('.quiz-count').textContent }));
// also check if unload warning dialog exists: listen for beforeunload? inspect listeners not easy; report none.
log('15-reload-timer.json', { before, after, errors: rec });
console.log(JSON.stringify({ before, after, errors: rec }, null, 2));
await browser.close();
