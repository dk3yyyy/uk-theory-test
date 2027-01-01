import { launch, attach, newRec, goto, sleep, BASE, log, EVIDENCE, initOnce } from './qa.mjs';
const browser = await launch();
const out = {};
const shots = EVIDENCE + '/shots';

const cur = (page) => page.evaluate(() => ({ id: session.currentQuestion.id, correct: session.currentQuestion.correct, idx: session.currentIndex, count: document.querySelector('.quiz-count')?.textContent, timer: document.querySelector('#timer-display')?.textContent, n: session.questions.length }));

async function answerN(page, n, correctCount) {
  for (let i = 0; i < n; i++) {
    const info = await page.evaluate(() => { try { return { correct: session.currentQuestion.correct, idx: session.currentIndex, qid: session.currentQuestion.id }; } catch { return null; } });
    if (!info) return { err: 'no session', i };
    const wantCorrect = i < correctCount;
    const letter = wantCorrect ? info.correct : ['A', 'B', 'C', 'D'].find(l => l !== info.correct);
    await page.evaluate((l) => { document.querySelector(`.option-btn[data-letter="${l}"]`)?.click(); }, letter);
    await sleep(260);
  }
  return { ok: true };
}

// ---------- Run 1: exact pass boundary 43/50 ----------
{
  const page = await browser.newPage();
  const rec = newRec(); attach(page, rec);
  await initOnce(page);
  await goto(page, BASE + 'pages/quiz.html?mode=mock');
  await sleep(600);
  const start = await page.evaluate(() => ({
    label: document.querySelector('#session-label')?.textContent,
    count: document.querySelector('.quiz-count')?.textContent,
    timer: document.querySelector('#timer-display')?.textContent,
    hint: !!document.querySelector('#btn-hint'),
    options: document.querySelectorAll('.option-btn').length,
    sessionQuestions: session.questions.length,
    timerComputed: getComputedStyle(document.querySelector('#timer-display')).display,
  }));
  await sleep(2200);
  const timerLater = await page.evaluate(() => document.querySelector('#timer-display')?.textContent);

  const q1 = await cur(page);
  const wrong1 = ['A', 'B', 'C', 'D'].find(l => l !== q1.correct);
  const immediate = await page.evaluate((l) => {
    document.querySelector(`.option-btn[data-letter="${l}"]`).click();
    return {
      anyCorrectClass: !!document.querySelector('.option-btn.correct'),
      anyIncorrectClass: !!document.querySelector('.option-btn.incorrect'),
      selected: document.querySelectorAll('.option-btn.selected').length,
      explanationVisible: document.querySelector('#explanation-panel')?.classList.contains('visible'),
      explanationText: document.querySelector('#explanation-result')?.textContent,
      countBefore: document.querySelector('.quiz-count')?.textContent,
      answerRecorded: session.answers.length, score: session.score,
    };
  }, wrong1);
  await sleep(350);
  const after1 = await page.evaluate(() => ({ count: document.querySelector('.quiz-count')?.textContent, disabledCount: document.querySelectorAll('.option-btn:disabled').length }));
  await page.screenshot({ path: `${shots}/mock-question.png` });

  // total 43 correct: 1 wrong already; 43 correct; 6 wrong
  const a = await answerN(page, 43, 43);
  const b = await answerN(page, 6, 0);
  await page.waitForFunction(() => location.pathname.endsWith('results.html'), { timeout: 20000 });
  await page.waitForSelector('#filter-wrong', { timeout: 20000 });
  await sleep(800);
  const res = await page.evaluate(() => ({
    url: location.href,
    hero: document.querySelector('#results-hero')?.innerText,
    passBadge: document.querySelector('.pass-badge')?.textContent,
    badgeClass: document.querySelector('.pass-badge')?.className,
    meta: document.querySelector('#session-meta')?.innerText,
    reviewCount: document.querySelectorAll('#review-list .review-item').length,
    reviewExplanations: document.querySelectorAll('.review-item .review-explanation').length,
    reviewHcLinks: document.querySelectorAll('.review-item .review-hc a').length,
    reviewHcBlocks: document.querySelectorAll('.review-item .review-hc').length,
    filters: [...document.querySelectorAll('.filter-pills .pill')].map(x => x.textContent),
    actions: document.querySelector('#action-buttons')?.innerText,
    retryHref: document.querySelector('#action-buttons a')?.getAttribute('href'),
    wrongBtn: document.querySelector('#btn-review-incorrect')?.textContent,
    sessionStorageScore: JSON.parse(sessionStorage.getItem('clearway_last_session') || 'null')?.score,
    heading: document.querySelector('#results-hero h1')?.textContent,
  }));
  await page.evaluate(() => document.querySelector('#filter-wrong')?.click());
  await sleep(300);
  const wrongFiltered = await page.evaluate(() => document.querySelectorAll('#review-list .review-item').length);
  await page.screenshot({ path: `${shots}/mock-results-pass.png`, fullPage: false });

  // retry session link
  await page.evaluate(() => { location.href = document.querySelector('#action-buttons a').getAttribute('href'); });
  await page.waitForFunction(() => location.pathname.endsWith('quiz.html'), { timeout: 15000 });
  await sleep(700);
  const retry = await page.evaluate(() => ({ url: location.search, count: document.querySelector('.quiz-count')?.textContent, timer: document.querySelector('#timer-display')?.textContent, label: document.querySelector('#session-label')?.textContent }));

  // browser back to results from retried quiz (should show results still)
  await page.goBack({ waitUntil: 'networkidle2' }).catch(() => {});
  await sleep(700);
  const backToResults = await page.evaluate(() => ({ url: location.href, filter: !!document.querySelector('#filter-wrong'), hero: document.querySelector('#results-hero')?.innerText?.slice(0, 40) }));

  // reload mid-quiz: start mock, answer 3, reload, inspect
  await goto(page, BASE + 'pages/quiz.html?mode=mock');
  await sleep(400);
  await answerN(page, 3, 3);
  const beforeReload = await cur(page);
  await page.reload({ waitUntil: 'networkidle2' });
  await sleep(700);
  const afterReload = await page.evaluate(() => ({ url: location.href, count: document.querySelector('.quiz-count')?.textContent, timer: document.querySelector('#timer-display')?.textContent, answered: typeof session !== 'undefined' ? session.answers.length : null, score: typeof session !== 'undefined' ? session.score : null }));

  out.run1 = { start, timerLater, q1, immediate, after1, a, b, res, wrongFiltered, retry, backToResults, beforeReload, afterReload, errors: rec };
  await page.close();
}

// ---------- Run 2: fail boundary 42/50 ----------
{
  const page = await browser.newPage();
  const rec = newRec(); attach(page, rec);
  await goto(page, BASE + 'pages/quiz.html?mode=mock');
  await sleep(500);
  await answerN(page, 42, 42);
  await answerN(page, 8, 0);
  await page.waitForFunction(() => location.pathname.endsWith('results.html'), { timeout: 20000 });
  await page.waitForSelector('.pass-badge', { timeout: 20000 });
  await sleep(500);
  out.run2 = await page.evaluate(() => ({
    hero: document.querySelector('#results-hero')?.innerText,
    passBadge: document.querySelector('.pass-badge')?.textContent,
    heading: document.querySelector('#results-hero h1')?.textContent,
    meta: document.querySelector('#session-meta')?.innerText,
    reviewCount: document.querySelectorAll('#review-list .review-item').length,
    wrongCount: document.querySelectorAll('#review-list .review-incorrect').length,
    weakCard: document.querySelector('#weak-areas')?.innerText?.slice(0, 140) || null,
  }));
  out.run2.errors = rec;
  await page.screenshot({ path: `${shots}/mock-results-fail.png` });
  await page.close();
}

// ---------- Quit flow ----------
{
  const page = await browser.newPage();
  const rec = newRec(); attach(page, rec);
  await goto(page, BASE + 'pages/quiz.html?category=attitude&count=5');
  await sleep(400);
  await page.evaluate(() => document.querySelector('#btn-quit').click());
  await sleep(200);
  const modal1 = await page.evaluate(() => ({ show: document.querySelector('#quit-modal').classList.contains('show'), visible: getComputedStyle(document.querySelector('#quit-modal')).display, title: document.querySelector('#quit-title')?.textContent }));
  await page.evaluate(() => document.querySelector('#btn-quit-cancel').click());
  await sleep(200);
  const modal2 = await page.evaluate(() => document.querySelector('#quit-modal').classList.contains('show'));
  const q = await page.evaluate(() => ({ correct: session.currentQuestion.correct }));
  await page.evaluate((l) => document.querySelector(`.option-btn[data-letter="${l}"]`).click(), q.correct);
  await sleep(300);
  await page.evaluate(() => document.querySelector('#btn-quit').click());
  await sleep(200);
  await page.evaluate(() => document.querySelector('#btn-quit-confirm').click());
  await page.waitForFunction(() => location.pathname.endsWith('index.html') || location.pathname === '/uk-theory-test/', { timeout: 15000 });
  await sleep(400);
  out.quit = { modal1, modalCancelCloses: !modal2, landed: await page.evaluate(() => location.pathname), errors: rec };
  await page.close();
}
await browser.close();
log('04-mock.json', out);
console.log(JSON.stringify(out, null, 2));
