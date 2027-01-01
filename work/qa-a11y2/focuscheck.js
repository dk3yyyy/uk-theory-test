const { launch, navigate, evaluate, sleep } = require('./cdp');
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
(async () => {
  const cdp = await launch();
  await navigate(cdp, BASE + 'pages/quiz.html?mode=practice', 2000);
  console.log(await evaluate(cdp, `(() => { const b=document.querySelector('.option-btn'); const before=getComputedStyle(b).borderRadius; b.focus(); const keyboard = b.matches(':focus-visible'); return {before, focusedRadius:getComputedStyle(b).borderRadius, focusVisible:keyboard}; })()`));
  // keyboard tab to an option so :focus-visible definitely applies
  await evaluate(cdp, `document.body.focus()`);
  for(let i=0;i<8;i++){ await cdp.send('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9}); await cdp.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9}); await sleep(120); }
  console.log(await evaluate(cdp, `(() => { const a=document.activeElement; return {tag:a.tagName, cls:a.className, fv:a.matches(':focus-visible'), radius:getComputedStyle(a).borderRadius, outline:getComputedStyle(a).outline}; })()`));
  process.exit(0);
})();
