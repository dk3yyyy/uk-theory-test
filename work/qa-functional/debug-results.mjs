import { launch, attach, newRec, goto, sleep, BASE } from './qa.mjs';
const browser = await launch();
const page = await browser.newPage();
const rec = newRec(); attach(page, rec);
await page.evaluateOnNewDocument(() => { localStorage.clear(); sessionStorage.clear(); });
await goto(page, BASE + 'pages/quiz.html?mode=mock');
await sleep(500);
for (let i = 0; i < 50; i++) {
  const info = await page.evaluate(() => {
    const q = QUESTIONS.find(x => x.question === document.querySelector('.question-text')?.textContent.trim());
    return { correct: q?.correct, count: document.querySelector('.quiz-count')?.textContent };
  });
  if (!info.correct) { console.log('no q at', i, info); break; }
  await page.evaluate((l) => document.querySelector(`.option-btn[data-letter="${l}"]`).click(), info.correct);
  await sleep(240);
}
await sleep(2500);
console.log('URL', page.url());
console.log('SESSION', await page.evaluate(() => sessionStorage.getItem('clearway_last_session')));
console.log('BODY', (await page.evaluate(() => document.body.innerText)).slice(0, 700));
console.log('HASFILTER', await page.evaluate(() => !!document.querySelector('#filter-wrong')));
console.log('MAINHTML', (await page.evaluate(() => document.querySelector('main')?.innerHTML || '')).slice(0, 300));
console.log('ERR', JSON.stringify(rec));
await page.screenshot({ path: '/home/ubuntu/uk-theory-test/work/qa-functional/shots/debug-results.png' });
await browser.close();
