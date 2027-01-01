const { launch, navigate, evaluate, screenshot, sleep, OUT } = require('./cdp');
const fs = require('fs');
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
async function setTheme(cdp, dark) { await evaluate(cdp, `(() => { const s=JSON.parse(localStorage.getItem('clearway_uk')||'{}'); s.settings=Object.assign({},s.settings,{darkMode:${dark}}); localStorage.setItem('clearway_uk', JSON.stringify(s)); })()`); }
(async () => {
  const cdp = await launch();
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  const res = {};

  // ── Hazard keyboard + canvas
  await navigate(cdp, BASE + 'pages/hazard.html', 1800);
  res.hazardFocus = await evaluate(cdp, `(() => { const c=document.getElementById('cv'); const ov=document.getElementById('ov-btn'); return {canvasTabIndex:c.tabIndex, canvasRole:c.getAttribute('role'), canvasAria:c.getAttribute('aria-label'), stageTabIndex:document.getElementById('stage').tabIndex, overlayRole:document.getElementById('overlay').getAttribute('role'), overlayLive:document.getElementById('overlay').getAttribute('aria-live'), hudLive:document.getElementById('hud-clicks').getAttribute('aria-live'), startMinH:document.getElementById('ov-btn').getBoundingClientRect().height, restartMinH:document.getElementById('btn-restart').getBoundingClientRect().height}; })()`);
  // keyboard: tab to start and press Enter
  const tabs = [];
  for (let i=0;i<6;i++){ await cdp.send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9}); await cdp.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9}); await sleep(150); tabs.push(await evaluate(cdp,`(()=>{const a=document.activeElement;return (a.id||a.tagName)+'|'+(a.getAttribute('aria-label')||a.textContent||'').trim().slice(0,30)})()`)); }
  res.hazardTabs = tabs;

  // ── Reduced motion + canvas animation check
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await navigate(cdp, BASE + 'pages/hazard.html', 1600);
  await evaluate(cdp, `document.getElementById('ov-btn').click()`);
  await sleep(800);
  const hash1 = await evaluate(cdp, `(() => { const c=document.getElementById('cv'); const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let s=0; for(let i=0;i<d.length;i+=997) s=(s*31+d[i])>>>0; return s; })()`);
  await sleep(900);
  const hash2 = await evaluate(cdp, `(() => { const c=document.getElementById('cv'); const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let s=0; for(let i=0;i<d.length;i+=997) s=(s*31+d[i])>>>0; return s; })()`);
  res.hazardCanvasAnimating = { hash1, hash2, changed: hash1 !== hash2, overlay: await evaluate(cdp, `document.getElementById('overlay').className`) };
  // keyboard Space registers click?
  await evaluate(cdp, `document.body.focus()`);
  await cdp.send('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32,text:' '});
  await cdp.send('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32});
  await sleep(300);
  res.hazardSpace = await evaluate(cdp, `document.getElementById('hud-clicks').textContent`);
  await cdp.send('Emulation.setEmulatedMedia', { features: [] });

  // ── Complete a practice quiz to populate results
  await navigate(cdp, BASE + 'pages/quiz.html?mode=practice', 2200);
  let count = 0;
  for (let i = 0; i < 25; i++) {
    const hasQ = await evaluate(cdp, `!!document.querySelector('.option-btn:not(:disabled)')`);
    if (!hasQ) break;
    await evaluate(cdp, `document.querySelectorAll('.option-btn')[${i % 4}].click()`);
    await sleep(350);
    const hasNext = await evaluate(cdp, `!!document.getElementById('btn-next')`);
    if (!hasNext) break;
    await evaluate(cdp, `document.getElementById('btn-next').click()`);
    await sleep(600);
    if (await evaluate(cdp, `location.pathname.endsWith('results.html')`)) break;
    count++;
  }
  res.quizLoopIterations = count;
  res.urlAfterQuiz = await evaluate(cdp, 'location.href');
  await sleep(1200);
  res.resultsSession = await evaluate(cdp, `!!sessionStorage.getItem('clearway_last_session')`);
  // audit results if there
  if ((await evaluate(cdp, 'location.pathname')).endsWith('results.html')) {
    res.resultsCheck = await evaluate(cdp, `(() => ({h1:document.querySelectorAll('h1').length, h1text:document.querySelector('h1')?.textContent, headings:[...document.querySelectorAll('h1,h2,h3')].map(e=>e.tagName+':'+e.textContent.trim().slice(0,40)), live:[...document.querySelectorAll('[aria-live],[role=status]')].map(e=>e.tagName+'#'+e.id+' live='+e.getAttribute('aria-live')+' role='+e.getAttribute('role')), scoreAria:document.querySelector('.score-circle')?.getAttribute('aria-label')}))()`);
    const audit = await evaluate(cdp, `(${require('./auditlib').AUDIT_JS})`);
    res.resultsContrast = audit.contrast;
    res.resultsSmall = audit.small;
    await screenshot(cdp, 'results-light.png');
    // dark
    await setTheme(cdp, true); await navigate(cdp, BASE + 'pages/results.html', 1800);
    // sessionStorage persists per tab across navigation
    const auditD = await evaluate(cdp, `(${require('./auditlib').AUDIT_JS})`);
    res.resultsContrastDark = auditD.contrast;
    await screenshot(cdp, 'results-dark.png');
    await setTheme(cdp, false);
  }

  fs.writeFileSync(`${OUT}/extras2.json`, JSON.stringify(res, null, 2));
  console.log(JSON.stringify(res, null, 2).slice(0, 7000));
  process.exit(0);
})();
