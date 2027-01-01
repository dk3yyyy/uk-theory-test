import { launch, attach, newRec, goto, sleep, BASE, log, EVIDENCE } from './qa.mjs';
import fs from 'node:fs';

const browser = await launch();
const results = { practice: {}, citations: [] };
const shots = EVIDENCE + '/shots';
fs.mkdirSync(shots, { recursive: true });

function state(bookmarks) {
  return JSON.stringify({ progress: {}, bookmarks, settings: { darkMode: false, autoAdvance: false, timerEnabled: true }, sessions: [] });
}

// ---------- A. normal category practice: hint / wrong answer / feedback ----------
{
  const page = await browser.newPage();
  const rec = newRec(); attach(page, rec);
  await page.evaluateOnNewDocument(() => { localStorage.clear(); sessionStorage.clear(); });
  await goto(page, BASE + 'pages/quiz.html?category=alertness&count=5');
  await sleep(500);

  const info = await page.evaluate(() => {
    const q = QUESTIONS.find(x => document.querySelector('.question-text')?.textContent.trim() === x.question);
    return { label: document.querySelector('#session-label').textContent, count: document.querySelector('.quiz-count')?.textContent, qid: q?.id, correct: q?.correct, hcRule: q?.hcRule, hint: q?.hint, qtext: q?.question };
  });
  results.practice.load = { ...info, errors: rec };
  const r = results.practice.flow = {};

  // hint
  r.hintBefore = await page.evaluate(() => ({ exists: !!document.querySelector('#btn-hint'), hidden: document.querySelector('#hint-text')?.classList.contains('hidden'), btn: document.querySelector('#btn-hint')?.textContent.trim() }));
  await page.click('#btn-hint'); await sleep(150);
  r.hintAfter = await page.evaluate(() => ({ hidden: document.querySelector('#hint-text')?.classList.contains('hidden'), btn: document.querySelector('#btn-hint')?.textContent.trim(), text: document.querySelector('#hint-text')?.textContent.slice(0, 40) }));
  await page.click('#btn-hint'); await sleep(150);
  r.hintToggledBack = await page.evaluate(() => document.querySelector('#hint-text')?.classList.contains('hidden'));

  // answer wrong
  const wrong = ['A', 'B', 'C', 'D'].find(l => l !== info.correct);
  await page.evaluate((l) => document.querySelector(`.option-btn[data-letter="${l}"]`).click(), wrong);
  await sleep(500);
  r.feedback = await page.evaluate(() => ({
    resultText: document.querySelector('#explanation-result')?.textContent,
    resultClass: document.querySelector('#explanation-result')?.className,
    panelVisible: document.querySelector('#explanation-panel')?.classList.contains('visible'),
    explanationLen: document.querySelector('.explanation-text')?.textContent.length,
    correctBtn: !!document.querySelector('.option-btn.correct'),
    incorrectBtn: !!document.querySelector('.option-btn.incorrect'),
    chosenClass: document.querySelector('.option-btn.incorrect')?.dataset.letter,
    hcRuleText: document.querySelector('.hc-rule')?.innerText,
    hcHref: document.querySelector('.hc-rule a')?.getAttribute('href'),
    bookmarkText: document.querySelector('#btn-bookmark')?.textContent.trim(),
    nextExists: !!document.querySelector('#btn-next'),
    hintRowStillThere: !!document.querySelector('.hint-row'),
  }));
  await page.screenshot({ path: `${shots}/practice-wrong.png`, fullPage: false });

  // bookmark toggle + persistence
  await page.evaluate(() => document.querySelector('#btn-bookmark').click());
  await sleep(150);
  r.bookmarkAfterClick = await page.evaluate(() => ({ text: document.querySelector('#btn-bookmark').textContent.trim(), stored: JSON.parse(localStorage.getItem('clearway_uk')).bookmarks }));
  await page.reload({ waitUntil: 'networkidle2' }); await sleep(400);
  // answer again (session restarts) to get to bookmark button
  const info2 = await page.evaluate(() => {
    const q = QUESTIONS.find(x => document.querySelector('.question-text')?.textContent.trim() === x.question);
    return { qid: q?.id, correct: q?.correct };
  });
  const wrong2 = ['A', 'B', 'C', 'D'].find(l => l !== info2.correct);
  await page.evaluate((l) => document.querySelector(`.option-btn[data-letter="${l}"]`).click(), wrong2);
  await sleep(400);
  r.bookmarkAfterReload = await page.evaluate(() => ({ text: document.querySelector('#btn-bookmark')?.textContent.trim(), active: document.querySelector('#btn-bookmark')?.classList.contains('active') }));
  // next question advances
  await page.evaluate(() => document.querySelector('#btn-next').click());
  await sleep(300);
  r.afterNext = await page.evaluate(() => ({ count: document.querySelector('.quiz-count')?.textContent, hasHint: !!document.querySelector('#btn-hint') }));
  await page.close();
}

// ---------- B. correct answer confirmation ----------
{
  const page = await browser.newPage();
  const rec = newRec(); attach(page, rec);
  await page.evaluateOnNewDocument(() => { localStorage.clear(); sessionStorage.clear(); });
  await goto(page, BASE + 'pages/quiz.html?category=motorway-rules&count=3');
  await sleep(400);
  const info = await page.evaluate(() => {
    const q = QUESTIONS.find(x => document.querySelector('.question-text')?.textContent.trim() === x.question);
    return { correct: q.correct, qid: q.id, hcRule: q.hcRule };
  });
  await page.evaluate((l) => document.querySelector(`.option-btn[data-letter="${l}"]`).click(), info.correct);
  await sleep(400);
  results.practice.correctConfirmation = { ...(await page.evaluate(() => ({ text: document.querySelector('#explanation-result').textContent, cls: document.querySelector('#explanation-result').className, panel: document.querySelector('#explanation-panel').classList.contains('visible'), hc: document.querySelector('.hc-rule')?.innerText || null }))), info, errors: rec };
  await page.close();
}

// ---------- C. citation links for 5 rules ----------
const CITATIONS = [
  ['Q001', '149'], ['Q011', '170'], ['Q063', '211'], ['Q077', '195'], ['Q272', '269'],
];
for (const [qid, expectRule] of CITATIONS) {
  const page = await browser.newPage();
  const rec = newRec(); attach(page, rec);
  await page.evaluateOnNewDocument((bm) => { localStorage.clear(); localStorage.setItem('clearway_uk', JSON.stringify({ progress: {}, bookmarks: [bm], settings: { darkMode: false, autoAdvance: false, timerEnabled: true }, sessions: [] })); }, qid);
  await goto(page, BASE + 'pages/quiz.html?mode=bookmarks');
  await sleep(400);
  const q = await page.evaluate((id) => { const x = QUESTIONS.find(y => y.id === id); return { id, rule: x.hcRule, q: x.question.slice(0, 50), correct: x.correct }; }, qid);
  const link = await page.evaluate(() => {
    const el = document.querySelector('.hc-rule a');
    return el ? { href: el.getAttribute('href'), text: el.innerText } : null;
  });
  if (!link) { results.citations.push({ qid, q, link: null, error: 'no citation link' }); await page.close(); continue; }
  // answer wrong to reveal if not already
  await page.evaluate((l) => document.querySelector(`.option-btn[data-letter="${l}"]`).click(), ['A', 'B', 'C', 'D'].find(l => l !== q.correct));
  await sleep(400);
  await page.evaluate(() => document.querySelector('.hc-rule a').click());
  await page.waitForFunction(() => location.pathname.endsWith('highway-code.html'), { timeout: 15000 });
  await sleep(2000);
  const land = await page.evaluate((rule) => {
    const el = document.getElementById('rule-' + rule);
    const nav = document.querySelector('.nav').getBoundingClientRect();
    const search = document.querySelector('.hc-search').getBoundingClientRect();
    const r = el ? el.getBoundingClientRect() : null;
    return {
      hash: location.hash, path: location.pathname,
      found: !!el,
      ruleTop: r ? Math.round(r.top) : null,
      navBottom: Math.round(nav.bottom), searchBottom: Math.round(search.bottom),
      ruleVisibleUnderHeader: r ? r.top >= nav.bottom : false,
      ruleAboveHeader: r ? r.bottom <= nav.bottom : null,
      ruleNumText: el?.querySelector('.hc-rule-num')?.textContent,
      targetStyled: el?.matches(':target'),
      scrollY: Math.round(scrollY),
    };
  }, expectRule);
  await page.screenshot({ path: `${shots}/cite-${qid}-rule${expectRule}.png` });
  results.citations.push({ qid, rule: q.hcRule, q, link, land, errors: rec });
  await page.close();
}
await browser.close();
log('03-practice.json', results);
console.log(JSON.stringify(results, null, 2));
