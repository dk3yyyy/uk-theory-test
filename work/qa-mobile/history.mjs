import { launch, BASE, sleep } from './cdp.mjs';
import fs from 'node:fs';
const OUT = '/home/ubuntu/uk-theory-test/work/qa-mobile';
const browser = await launch({ port: 9344, profile: OUT + '/profile-history' });
const p = await browser.newPage();
await p.media('light'); await p.viewport(390, 844, true);
const out = [];
const snap = async (step) => {
  const s = await p.eval(`({
    step: ${JSON.stringify(step)}, url: location.href.replace(location.origin, ''), title: document.title,
    h1: (document.querySelector('h1')||{}).textContent?.trim().slice(0,60),
    home: !!document.querySelector('.lp-hero'), cats: !!document.querySelector('.cat-card'), quiz: !!document.querySelector('#quiz-area'), results: !!document.querySelector('#results-hero'), hc: !!document.getElementById('hc-list'),
    quizQ: (document.querySelector('.q-text, .question-text, .q-card')?.textContent || '').trim().slice(0,60),
    resultsNoSession: document.body.innerText.includes('No results to show'),
    rule211: (()=>{const e=document.getElementById('rule-211'); if(!e) return null; const b=e.getBoundingClientRect(); return {top:+b.top.toFixed(1), visible:b.bottom>120};})(),
    scrollY: +scrollY.toFixed(0), histLen: history.length
  })`);
  out.push(s); console.log(JSON.stringify(s));
};
const clickSel = async (sel) => { await p.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.click(); return !!e; })()`); await sleep(1200); };
const clickText = async (text, sel='a') => { await p.eval(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find(x => x.textContent.trim().toLowerCase().includes(${JSON.stringify(text)}.toLowerCase())); if (e) e.click(); return !!e; })()`); await sleep(1200); };

await p.goto(BASE, 1400);
await snap('home');
await clickText('Practise by topic'); await snap('clicked Practise by topic');
await clickSel('.cat-card'); await snap('clicked first category card');
await p.eval(`history.back()`); await sleep(1400); await snap('back #1');
await p.eval(`history.back()`); await sleep(1400); await snap('back #2');
await p.eval(`history.forward()`); await sleep(1400); await snap('forward #1');
await p.eval(`history.forward()`); await sleep(1400); await snap('forward #2');

// Deep link + back from Highway Code
await p.goto(BASE + 'pages/highway-code.html#rule-211', 2400);
await snap('highway deep link 211');
await clickText('Home'); await snap('clicked nav Home');
await p.eval(`history.back()`); await sleep(2200); await snap('back to rule 211');
await p.eval(`history.forward()`); await sleep(1400); await snap('forward to home');

// Results history: 1-question quiz then back
await p.goto(BASE + 'pages/quiz.html?mode=category&category=alertness&count=1', 1400);
await snap('1-question quiz');
await p.eval(`document.querySelector('.option-btn').click()`); await sleep(700);
await p.eval(`(() => { const b = document.getElementById('btn-next'); if (b) b.click(); return b ? b.textContent.trim() : null; })()`); await sleep(1400);
await snap('after answer + next/See results');
if (await p.eval(`!!document.querySelector('#results-hero')`) === false) {
  await p.eval(`(() => { const b = document.getElementById('btn-next'); if (b) b.click(); })()`); await sleep(1200);
  await snap('second next');
}
await p.eval(`history.back()`); await sleep(1500); await snap('back from results');
await p.eval(`history.forward()`); await sleep(1500); await snap('forward to results');

fs.writeFileSync(OUT + '/history.json', JSON.stringify(out, null, 2));
await p.send('Browser.close'); browser.proc.kill();
