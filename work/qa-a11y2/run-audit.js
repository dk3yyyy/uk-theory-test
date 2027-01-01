const { launch, navigate, evaluate, sleep, OUT } = require('./cdp');
const { AUDIT_JS, SEM_JS } = require('./auditlib');
const fs = require('fs');
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
const pages = [
  ['landing', BASE],
  ['categories', BASE + 'pages/categories.html'],
  ['quiz', BASE + 'pages/quiz.html'],
  ['results', BASE + 'pages/results.html'],
  ['dashboard', BASE + 'pages/dashboard.html'],
  ['hazard', BASE + 'pages/hazard.html'],
  ['highway-code', BASE + 'pages/highway-code.html'],
];
(async () => {
  const cdp = await launch();
  const results = {};
  for (const [name, url] of pages) {
    results[name] = {};
    for (const theme of ['light', 'dark']) {
      await navigate(cdp, url, 1500);
      await evaluate(cdp, `(() => { const s = JSON.parse(localStorage.getItem('clearway_uk')||'null')||{settings:{}}; s.settings=s.settings||{}; s.settings.darkMode=${theme === 'dark'}; localStorage.setItem('clearway_uk', JSON.stringify(s)); })()`);
      await navigate(cdp, url, 1600);
      await sleep(600);
      const audit = await evaluate(cdp, AUDIT_JS);
      const sem = await evaluate(cdp, SEM_JS);
      const bg = await evaluate(cdp, `getComputedStyle(document.body).backgroundColor`);
      results[name][theme] = { themeAttr: await evaluate(cdp, `document.documentElement.getAttribute('data-theme')`), bodyBg: bg, audit, sem };
      console.log(name, theme, 'contrastFailures=', audit.contrast.length, 'smallTargets=', audit.small.length, 'h1=', sem.h1Count);
    }
  }
  fs.writeFileSync(`${OUT}/audit-raw.json`, JSON.stringify(results, null, 2));
  process.exit(0);
})();
