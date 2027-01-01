const { launch, navigate, evaluate, sleep, OUT } = require('./cdp');
const fs = require('fs');
const axe = fs.readFileSync('/home/ubuntu/uk-theory-test/work/qa-a11y/axe.min.js', 'utf8');
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
async function runAxe(cdp) {
  await evaluate(cdp, axe);
  const r = await evaluate(cdp, `axe.run(document, { resultTypes: ['violations'] }).then(r => r.violations.map(v => ({id:v.id, impact:v.impact, help:v.help, n:v.nodes.length, nodes:v.nodes.slice(0,3).map(n=>({html:n.html.slice(0,140), failure:n.failureSummary && n.failureSummary.slice(0,200)}))})))`);
  return r;
}
(async () => {
  const cdp = await launch();
  const out = {};
  const cases = [
    ['landing', ''],
    ['categories', 'pages/categories.html'],
    ['quiz', 'pages/quiz.html?mode=practice'],
    ['highway-code', 'pages/highway-code.html'],
    ['hazard', 'pages/hazard.html'],
    ['dashboard', 'pages/dashboard.html'],
  ];
  for (const [name, path] of cases) {
    await navigate(cdp, BASE + path, 1800);
    await sleep(700);
    out[name] = await runAxe(cdp);
    console.log('==', name, out[name].map(v => v.id + '(' + v.n + ')').join(', '));
  }
  // quiz answered
  await navigate(cdp, BASE + 'pages/quiz.html?mode=practice', 2000);
  await evaluate(cdp, `document.querySelectorAll('.option-btn')[0].click()`);
  await sleep(700);
  out['quiz-answered'] = await runAxe(cdp);
  console.log('== quiz-answered', out['quiz-answered'].map(v => v.id + '(' + v.n + ')').join(', '));
  // results with session: run quick quiz via sessionStorage from previous? do loop
  await navigate(cdp, BASE + 'pages/quiz.html?mode=practice', 1900);
  for (let i = 0; i < 25; i++) {
    const has = await evaluate(cdp, `!!document.querySelector('.option-btn:not(:disabled)')`);
    if (!has) break;
    await evaluate(cdp, `document.querySelectorAll('.option-btn')[${i%4}].click()`);
    await sleep(280);
    const nxt = await evaluate(cdp, `!!document.getElementById('btn-next')`);
    if (!nxt) break;
    await evaluate(cdp, `document.getElementById('btn-next').click()`);
    await sleep(450);
    if ((await evaluate(cdp, 'location.pathname')).endsWith('results.html')) break;
  }
  await sleep(900);
  if ((await evaluate(cdp, 'location.pathname')).endsWith('results.html')) {
    out['results'] = await runAxe(cdp);
    console.log('== results', out['results'].map(v => v.id + '(' + v.n + ')').join(', '));
  } else console.log('did not reach results', await evaluate(cdp, 'location.href'));
  fs.writeFileSync(`${OUT}/axe.json`, JSON.stringify(out, null, 2));
  process.exit(0);
})();
