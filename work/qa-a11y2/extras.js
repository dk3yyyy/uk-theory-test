const { launch, navigate, evaluate, screenshot, sleep, OUT } = require('./cdp');
const fs = require('fs');
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
function ratio(hex1, hex2) {
  const p = h => { h = h.replace('#',''); if (h.length===3) h=h.split('').map(c=>c+c).join(''); return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]; };
  const f = v => { v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4); };
  const L = ([r,g,b]) => 0.2126*f(r)+0.7152*f(g)+0.0722*f(b);
  const a=p(hex1), b=p(hex2); return ((Math.max(L(a),L(b))+0.05)/(Math.min(L(a),L(b))+0.05)).toFixed(2);
}
console.log('focus ring light #8a5c17 on #f7f5f0:', ratio('#8a5c17','#f7f5f0'), 'on #fff:', ratio('#8a5c17','#ffffff'));
console.log('focus ring dark #c79a52 on #0e1724:', ratio('#c79a52','#0e1724'), 'on #15212f:', ratio('#c79a52','#15212f'));
console.log('border-control light #9c917c on #fff:', ratio('#9c917c','#ffffff'), 'on #f7f5f0:', ratio('#9c917c','#f7f5f0'));
console.log('border-control dark #5f7592 on #15212f:', ratio('#5f7592','#15212f'), 'on #0e1724:', ratio('#5f7592','#0e1724'));
console.log('--error light #a1332c on error-bg #f7e7e5:', ratio('#a1332c','#f7e7e5'), 'success #1c6b4a on #e7efe9:', ratio('#1c6b4a','#e7efe9'));
console.log('dark error #d97a70 on #2a1614:', ratio('#d97a70','#2a1614'), 'success #4ea57c on #12261e:', ratio('#4ea57c','#12261e'));
console.log('quiz option letter light #4d5d72 on #d9d2c4:', ratio('#4d5d72','#d9d2c4'));
console.log('hint-text light accent #8a5c17 on rgba tint of #fff:', ratio('#8a5c17','#f4ede2'));

(async () => {
  const cdp = await launch();
  const res = {};

  // AX tree names for quiz options
  await navigate(cdp, BASE + 'pages/quiz.html?mode=practice', 1800);
  await evaluate(cdp, `localStorage.setItem('clearway_uk', JSON.stringify({settings:{darkMode:false}}))`);
  await navigate(cdp, BASE + 'pages/quiz.html?mode=practice', 2200);
  await evaluate(cdp, `document.querySelectorAll('.option-btn')[0].focus()`);
  const ax = await cdp.send('Accessibility.getFullAXTree', {});
  const nodes = ax.nodes.filter(n => n.role && ['button','link','textbox','combobox','heading'].includes(n.role.value));
  res.axSample = nodes.slice(0, 25).map(n => ({ role: n.role.value, name: n.name && n.name.value, desc: n.description && n.description.value, ignored: n.ignored }));

  // Hint: open, inspect
  await evaluate(cdp, `document.getElementById('btn-hint') && document.getElementById('btn-hint').click()`);
  await sleep(400);
  res.hint = await evaluate(cdp, `(() => { const h=document.getElementById('hint-text'); const b=document.getElementById('btn-hint'); const cs=getComputedStyle(h); return {text:h.textContent.slice(0,120), cls:h.className, display:cs.display, color:cs.color, bg:cs.backgroundColor, expanded:b.getAttribute('aria-expanded'), controls:b.getAttribute('aria-controls'), ariaLive:h.getAttribute('aria-live'), role:h.getAttribute('role')}; })()`);

  // Modal initial hidden-but-focusable check
  res.modalHidden = await evaluate(cdp, `(() => { const m=document.getElementById('quit-modal'); const b=document.getElementById('btn-quit-cancel'); const cs=getComputedStyle(m); const bs=getComputedStyle(b); const r=b.getBoundingClientRect(); return {overlayOpacity:cs.opacity, overlayVisibility:cs.visibility, overlayDisplay:cs.display, btnVisibility:bs.visibility, btnTabIndex:b.tabIndex, rect:[r.width,r.height], inAriaHidden:!!m.closest('[aria-hidden=true]'), hidden:!!m.closest('[hidden]')}; })()`);
  res.modalTabbable = await evaluate(cdp, `(() => { const out=[]; const m=document.getElementById('quit-modal'); m.querySelectorAll('button,a').forEach(b=>{ b.focus(); out.push({id:b.id, isActive:document.activeElement===b}); }); return out; })()`);

  // Escape test with keyDown (not raw) and via JS event
  await evaluate(cdp, `document.getElementById('btn-quit').click()`);
  await sleep(500);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
  await sleep(400);
  res.escapeKeyDown = await evaluate(cdp, `document.getElementById('quit-modal').className`);
  // reopen and test focus trap via Tab
  await evaluate(cdp, `document.getElementById('btn-quit').click()`);
  await sleep(300);
  res.modalFocusOnOpen = await evaluate(cdp, `({id:document.activeElement.id, tag:document.activeElement.tagName})`);
  const tabs = [];
  for (let i=0;i<5;i++){ await cdp.send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9}); await cdp.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9}); await sleep(200); tabs.push(await evaluate(cdp,`document.activeElement.id||document.activeElement.tagName`)); }
  res.modalTabCycle = tabs;
  // close modal for next tests
  await evaluate(cdp, `document.getElementById('quit-modal').classList.remove('show')`);

  // Next after answer: does Tab reach bookmark/next from body? 
  await navigate(cdp, BASE + 'pages/quiz.html?mode=practice', 2200);
  await evaluate(cdp, `document.querySelectorAll('.option-btn')[0].click()`);
  await sleep(500);
  res.focusAfterClick = await evaluate(cdp, `({tag:document.activeElement.tagName, id:document.activeElement.id})`);

  // Reduced motion
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await navigate(cdp, BASE, 1400);
  res.reducedMotion = await evaluate(cdp, `(() => { const el=document.querySelector('.lp-card'); const cs=getComputedStyle(el); const b=document.querySelector('.lp-btn'); return {cardTransition:cs.transitionDuration, btnTransition:getComputedStyle(b).transitionDuration, anim:getComputedStyle(document.querySelector('.lp-card')).animationDuration}; })()`);
  await navigate(cdp, BASE + 'pages/hazard.html', 1600);
  res.hazardReducedMotion = await evaluate(cdp, `(() => { const c=document.getElementById('cv'); return {canvas:!!c, w:c.width, h:c.height, hasCtx:!!c.getContext('2d'), transition:getComputedStyle(document.getElementById('overlay')).transitionDuration}; })()`);
  // start clip and check frame advances
  const before = await evaluate(cdp, `(() => { const c=document.getElementById('cv'); const d=c.getContext('2d').getImageData(100,100,1,1).data; return [...d].join(','); })()`);
  await evaluate(cdp, `document.getElementById('ov-btn').click()`);
  await sleep(1800);
  const after = await evaluate(cdp, `(() => { const c=document.getElementById('cv'); const d=c.getContext('2d').getImageData(100,100,1,1).data; return {px:[...d].join(','), overlayHidden:document.getElementById('overlay').className, hud:document.getElementById('hud-clip').textContent}; })()`);
  res.hazardAnim = { before, after };
  await cdp.send('Emulation.setEmulatedMedia', { features: [] });

  // Button types and theme aria-label toggling on subpage
  await navigate(cdp, BASE, 1400);
  res.themeToggle = await evaluate(cdp, `(() => { const b=document.getElementById('btn-theme'); const l0=b.getAttribute('aria-label'); b.click(); const l1=b.getAttribute('aria-label'); return {before:l0, after:l1, dark:document.documentElement.getAttribute('data-theme')}; })()`);
  await evaluate(cdp, `localStorage.setItem('clearway_uk', JSON.stringify({settings:{darkMode:false}}))`);

  fs.writeFileSync(`${OUT}/extras.json`, JSON.stringify(res, null, 2));
  console.log(JSON.stringify(res, null, 2).slice(0, 9000));
  process.exit(0);
})();
