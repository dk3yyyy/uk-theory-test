const { launch, navigate, evaluate, screenshot, sleep, OUT } = require('./cdp');
const fs = require('fs');
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';

async function key(cdp, k, code, vk, extra = {}) {
  await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, ...extra });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, ...extra });
  await sleep(150);
}
async function tab(cdp) { await key(cdp, 'Tab', 'Tab', 9); }
async function active(cdp) {
  return evaluate(cdp, `(() => { const a=document.activeElement; if(!a||a===document.body) return {tag:'BODY'}; const cs=getComputedStyle(a); const r=a.getBoundingClientRect(); return {tag:a.tagName, id:a.id, cls:a.className, text:(a.getAttribute('aria-label')||a.textContent||'').trim().replace(/\\s+/g,' ').slice(0,60), href:a.getAttribute('href'), focusVisible:a.matches(':focus-visible'), outline:cs.outline, outlineOffset:cs.outlineOffset, outlineColor:cs.outlineColor, outlineWidth:cs.outlineWidth, boxShadow:cs.boxShadow, rect:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]}; })()`);
}

(async () => {
  const cdp = await launch();
  const res = { landingTabs: [], quizTabs: [] };

  // ── Landing keyboard
  await navigate(cdp, BASE, 1500);
  await evaluate(cdp, `localStorage.removeItem('clearway_uk')`);
  await navigate(cdp, BASE, 1500);
  await evaluate(cdp, `document.body.setAttribute('tabindex','-1'); document.body.focus(); document.body.removeAttribute('tabindex'); document.activeElement.blur()`);
  res.landingTabs.push(await active(cdp));
  for (let i = 0; i < 14; i++) { await tab(cdp); res.landingTabs.push(await active(cdp)); }

  // Activate Start mock via keyboard: reach it then Enter
  const startInfo = await evaluate(cdp, `(() => { const a=[...document.querySelectorAll('a')].find(a=>a.textContent.includes('Start a mock test')); if(!a) return null; a.focus(); return {text:a.textContent.trim(), href:a.href, focusVisible:a.matches(':focus-visible'), outline:getComputedStyle(a).outline}; })()`);
  res.landingStartFocus = startInfo;
  await key(cdp, 'Enter', 'Enter', 13);
  await sleep(1800);
  res.afterStartEnter = { url: await evaluate(cdp, 'location.href'), title: await evaluate(cdp, 'document.title') };
  fs.writeFileSync(`${OUT}/interact-landing.json`, JSON.stringify(res, null, 2));

  // ── Quiz
  await navigate(cdp, BASE + 'pages/quiz.html?mode=practice', 2000);
  res.quizUrl = await evaluate(cdp, 'location.href');
  res.quizState0 = await evaluate(cdp, `(() => ({h1:document.querySelectorAll('h1').length, q:document.querySelector('.question-text')?.textContent.slice(0,80), opts:[...document.querySelectorAll('.option-btn')].map(b=>({label:b.getAttribute('aria-label'), text:b.textContent.trim().replace(/\\s+/g,' ').slice(0,60), disabled:b.disabled, type:b.getAttribute('type'), h:Math.round(b.getBoundingClientRect().height)}))}))()`);
  // Tab order from top of quiz
  await evaluate(cdp, `document.activeElement.blur()`);
  for (let i = 0; i < 10; i++) { await tab(cdp); res.quizTabs.push(await active(cdp)); }

  // Focus option and press Enter to answer (keyboard activation)
  await evaluate(cdp, `document.querySelectorAll('.option-btn')[0].focus()`);
  res.optionFocus = await active(cdp);
  await key(cdp, 'Enter', 'Enter', 13);
  await sleep(700);
  res.afterAnswer = await evaluate(cdp, `(() => {
    const panel=document.getElementById('explanation-panel');
    const result=document.getElementById('explanation-result');
    const cs=result?getComputedStyle(result):null;
    return {panelClass:panel?.className, resultText:result?.textContent, resultClass:result?.className,
      resultColor:cs?.color, resultBg:cs?.backgroundColor, ariaLive:result?.getAttribute('aria-live'), role:result?.getAttribute('role'),
      activeTag:document.activeElement.tagName, activeText:(document.activeElement.getAttribute('aria-label')||document.activeElement.textContent||'').slice(0,40),
      opts:[...document.querySelectorAll('.option-btn')].map(b=>({label:b.getAttribute('aria-label'), cls:b.className, disabled:b.disabled})),
      bookmark: !!document.getElementById('btn-bookmark'), hint: !!document.getElementById('btn-hint')};
  })()`);
  res.contrastAnswered = await evaluate(cdp, `(${require('./auditlib').AUDIT_JS})`);
  await screenshot(cdp, 'quiz-answered-light.png');

  // Bookmark & Next keyboard reachable?
  res.quizTabsAfter = [];
  await evaluate(cdp, `document.getElementById('btn-bookmark')?.focus()`);
  res.bookmarkFocus = await active(cdp);
  await evaluate(cdp, `document.getElementById('btn-next')?.focus()`);
  res.nextFocus = await active(cdp);
  await key(cdp, 'Enter', 'Enter', 13);
  await sleep(1200);
  res.afterNext = await evaluate(cdp, `(() => ({q:document.querySelector('.question-text')?.textContent.slice(0,60), count:document.querySelector('.quiz-count')?.textContent, expPanel:document.getElementById('explanation-panel')?.className}))()`);

  // Quit + Escape
  await evaluate(cdp, `document.getElementById('btn-quit').focus()`);
  res.quitFocus = await active(cdp);
  await key(cdp, 'Enter', 'Enter', 13);
  await sleep(600);
  res.modalOpen = await evaluate(cdp, `(() => { const m=document.getElementById('quit-modal'); return {cls:m.className, disp:getComputedStyle(m).display, vis:getComputedStyle(m).visibility, active:document.activeElement.id||document.activeElement.tagName, focusVisible:document.activeElement.matches(':focus-visible'), ariaHidden:m.getAttribute('aria-hidden'), ariaModal:m.getAttribute('aria-modal'), role:m.getAttribute('role')}; })()`);
  await key(cdp, 'Escape', 'Escape', 27);
  await sleep(500);
  res.afterEscape = await evaluate(cdp, `(() => { const m=document.getElementById('quit-modal'); return {cls:m.className, disp:getComputedStyle(m).display, active:document.activeElement.id||document.activeElement.tagName}; })()`);

  // Toolbar theme toggle focus
  await evaluate(cdp, `document.getElementById('btn-theme').focus()`);
  res.themeFocus = await active(cdp);

  fs.writeFileSync(`${OUT}/interact.json`, JSON.stringify(res, null, 2));
  console.log(JSON.stringify(res, null, 2).slice(0, 8000));
  process.exit(0);
})();
