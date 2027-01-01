import { launch, attach, newRec, goto, sleep, BASE, log, initOnce, EVIDENCE } from './qa.mjs';
const browser = await launch();
const page = await browser.newPage();
const rec = newRec(); attach(page, rec);
await initOnce(page, { progress: {}, bookmarks: ['Q001', 'Q014'], settings: { darkMode: false, autoAdvance: false, timerEnabled: true }, sessions: [] });
const out = {};
await goto(page, BASE + 'pages/quiz.html?mode=bookmarks');
await sleep(500);
out.start = await page.evaluate(() => ({ label: document.querySelector('#session-label')?.textContent, count: document.querySelector('.quiz-count')?.textContent, q: session.currentQuestion.id }));
const answerWrong = async () => {
  const cur = await page.evaluate(() => ({ correct: session.currentQuestion.correct, id: session.currentQuestion.id }));
  await page.evaluate((l) => document.querySelector(`.option-btn[data-letter="${l}"]`).click(), ['A', 'B', 'C', 'D'].find(l => l !== cur.correct));
  await sleep(400);
  return cur;
};
out.answer = await answerWrong();
out.btnInitial = await page.evaluate(() => ({ text: document.querySelector('#btn-bookmark').textContent.trim(), active: document.querySelector('#btn-bookmark').classList.contains('active') }));
await page.evaluate(() => document.querySelector('#btn-bookmark').click());
await sleep(200);
out.btnAfterRemove = await page.evaluate(() => ({ text: document.querySelector('#btn-bookmark').textContent.trim(), active: document.querySelector('#btn-bookmark').classList.contains('active'), stored: JSON.parse(localStorage.getItem('clearway_uk')).bookmarks }));
await page.evaluate(() => document.querySelector('#btn-bookmark').click());
await sleep(200);
out.btnAfterAdd = await page.evaluate(() => ({ text: document.querySelector('#btn-bookmark').textContent.trim(), active: document.querySelector('#btn-bookmark').classList.contains('active'), stored: JSON.parse(localStorage.getItem('clearway_uk')).bookmarks }));

// reload, answer the same pre-bookmarked question again and inspect the label
await page.reload({ waitUntil: 'networkidle2' });
await sleep(600);
out.afterReloadStart = await page.evaluate(() => ({ q: session.currentQuestion.id, count: document.querySelector('.quiz-count')?.textContent }));
out.answerAfterReload = await answerWrong();
out.btnAfterReload = await page.evaluate(() => ({ text: document.querySelector('#btn-bookmark').textContent.trim(), active: document.querySelector('#btn-bookmark').classList.contains('active') }));

// dashboard reflects bookmarks
await goto(page, BASE + 'pages/dashboard.html');
await sleep(500);
out.dashboard = await page.evaluate(() => ({
  bookmarks: [...document.querySelectorAll('#bookmarks-list .bookmark-item')].map(x => x.innerText.replace(/\s+/g, ' ').slice(0, 80)),
  bookmarkActionsVisible: document.querySelector('#bookmarks-actions')?.style.display,
  sessionsText: document.querySelector('#sessions-list')?.innerText.slice(0, 200),
  stats: document.querySelector('#overall-stats')?.innerText.replace(/\s+/g, ' '),
}));
// remove a bookmark via dashboard and reload
await page.evaluate(() => document.querySelector('.btn-remove-bookmark')?.click());
await sleep(250);
out.dashAfterRemove = await page.evaluate(() => ({ count: document.querySelectorAll('#bookmarks-list .bookmark-item').length, stored: JSON.parse(localStorage.getItem('clearway_uk')).bookmarks }));
await page.reload({ waitUntil: 'networkidle2' });
await sleep(500);
out.dashAfterReload = await page.evaluate(() => document.querySelectorAll('#bookmarks-list .bookmark-item').length);
out.errors = rec;
await browser.close();
log('05-bookmarks.json', out);
console.log(JSON.stringify(out, null, 2));
