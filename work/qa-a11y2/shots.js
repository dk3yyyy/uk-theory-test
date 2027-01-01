const { launch, navigate, evaluate, screenshot, sleep, OUT } = require('./cdp');
const fs = require('fs');
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
async function theme(cdp, dark) {
  await evaluate(cdp, `(() => { const s=JSON.parse(localStorage.getItem('clearway_uk')||'{}'); s.settings=Object.assign({},s.settings,{darkMode:${dark}}); localStorage.setItem('clearway_uk', JSON.stringify(s)); })()`);
}
(async () => {
  const cdp = await launch();
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  // Landing
  for (const dark of [false, true]) {
    await navigate(cdp, BASE, 1400); await theme(cdp, dark); await navigate(cdp, BASE, 1500);
    await sleep(700);
    await screenshot(cdp, `landing-${dark ? 'dark' : 'light'}.png`);
  }
  // Quiz answered
  for (const dark of [false, true]) {
    await navigate(cdp, BASE + 'pages/quiz.html?mode=practice', 1500); await theme(cdp, dark); await navigate(cdp, BASE + 'pages/quiz.html?mode=practice', 2200);
    await evaluate(cdp, `document.querySelectorAll('.option-btn')[1].click()`);
    await sleep(1000);
    await screenshot(cdp, `quiz-answered-${dark ? 'dark' : 'light'}.png`);
  }
  // Highway code
  for (const dark of [false, true]) {
    await navigate(cdp, BASE + 'pages/highway-code.html', 1500); await theme(cdp, dark); await navigate(cdp, BASE + 'pages/highway-code.html', 2200);
    await sleep(800);
    await screenshot(cdp, `highway-code-${dark ? 'dark' : 'light'}.png`);
  }
  // Hazard
  for (const dark of [false, true]) {
    await navigate(cdp, BASE + 'pages/hazard.html', 1500); await theme(cdp, dark); await navigate(cdp, BASE + 'pages/hazard.html', 2200);
    await sleep(800);
    await screenshot(cdp, `hazard-${dark ? 'dark' : 'light'}.png`);
  }
  // top-of-page plus full page? capture 1280x900 above the fold
  process.exit(0);
})();
