import { launch, BASE } from './cdp.mjs';
const b = await launch({ port: 9349, profile: '/home/ubuntu/uk-theory-test/work/qa-mobile/profile-dl' });
const p = await b.newPage();
await p.media('light'); await p.viewport(390, 844, true);
await p.goto(BASE + 'pages/highway-code.html#rule-211', 2600);
const res = await p.eval(`(() => {
  const out = {};
  ['rule-208','rule-209','rule-210','rule-211','rule-212'].forEach(id => {
    const e = document.getElementById(id);
    if (e) { const r = e.getBoundingClientRect(); out[id] = { top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), h: +r.height.toFixed(1) }; }
  });
  const s = document.querySelector('.hc-search').getBoundingClientRect();
  const ruleAt = y => { const e = document.elementFromPoint(195, y); const r = e && e.closest('.hc-rule'); return r ? r.id : null; };
  return { out, searchTop: +s.top.toFixed(1), searchBottom: +s.bottom.toFixed(1), navBottom: +document.querySelector('.nav').getBoundingClientRect().bottom.toFixed(1),
    at93: ruleAt(93), at120: ruleAt(120), at245: ruleAt(245), at250: ruleAt(250), at260: ruleAt(260), scrollY: scrollY };
})()`);
console.log(JSON.stringify(res, null, 2));
await p.send('Browser.close'); b.proc.kill();
