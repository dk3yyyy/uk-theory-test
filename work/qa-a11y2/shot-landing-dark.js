const { launch, navigate, evaluate, screenshot, sleep } = require('./cdp');
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
(async () => {
  const cdp = await launch();
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await navigate(cdp, BASE, 1500);
  await evaluate(cdp, `(() => { const s=JSON.parse(localStorage.getItem('clearway_uk')||'{}'); s.settings=Object.assign({},s.settings,{darkMode:true}); localStorage.setItem('clearway_uk', JSON.stringify(s)); })()`);
  await navigate(cdp, BASE, 1500);
  await evaluate(cdp, `document.querySelector('.lp-card--mock').scrollIntoView({block:'center'})`);
  await sleep(600);
  await screenshot(cdp, 'landing-dark-mockcard.png');
  const info = await evaluate(cdp, `(() => { const c=document.querySelector('.lp-card--mock'); const cs=getComputedStyle(c); const p=c.querySelector('p'); const k=c.querySelector('.k'); return {cardBg:cs.backgroundColor, cardColor:cs.color, pColor:getComputedStyle(p).color, kColor:getComputedStyle(k).color, h3:getComputedStyle(c.querySelector('h3')).color, colorScheme:getComputedStyle(document.documentElement).colorScheme}; })()`);
  console.log(JSON.stringify(info, null, 2));
  process.exit(0);
})();
