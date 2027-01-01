import { launch, BASE, sleep } from './cdp.mjs';
import fs from 'node:fs';
const OUT = '/home/ubuntu/uk-theory-test/work/qa-mobile';
const browser = await launch({ port: 9338, profile: OUT + '/profile-sw' });
const p = await browser.newPage();
await p.media('light');
await p.viewport(390, 844, true);
const out = {};
const probe = `(() => ({
  url: location.href, title: document.title,
  h1: (document.querySelector('h1') || {}).textContent?.trim().slice(0,80),
  home: !!document.querySelector('.lp-hero'), quiz: !!document.querySelector('#quiz-area'), hc: !!document.getElementById('hc-list'),
  sheetRules: [...document.styleSheets].reduce((n,s)=>{try{return n+s.cssRules.length}catch{return n}},0),
  navLinks: [...document.querySelectorAll('.nav-links a, .lp-links a')].filter(a=>a.checkVisibility()).map(a=>a.textContent.trim()),
  heroImg: (() => { const i=document.querySelector('.lp-sample-sign img'); return i?{src:i.currentSrc, nat:i.naturalWidth}:null })(),
  quizQ: (document.querySelector('.q-text, .question-text, .q-card')?.textContent || '').trim().slice(0,80),
  bodyText: document.body.innerText.trim().slice(0,160),
  swController: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
  manifest: (document.querySelector('link[rel=manifest]')||{}).href || null,
  themeColor: (document.querySelector('meta[name=theme-color]')||{}).content || null
}))()`;

await p.goto(BASE, 2000);
out.online = await p.eval(probe);
out.swReady = await p.eval(`(async () => {
  const reg = await navigator.serviceWorker.ready;
  const keys = await caches.keys();
  const cachesInfo = {};
  for (const k of keys) { const c = await caches.open(k); cachesInfo[k] = (await c.keys()).length; }
  return { scope: reg.scope, controller: !!navigator.serviceWorker.controller, active: reg.active && reg.active.state, keys, cachesInfo };
})()`);
// wait for all precache to settle
out.swSettled = await p.eval(`(async () => {
  for (let i=0;i<40;i++) {
    const keys = await caches.keys();
    let total = 0;
    for (const k of keys) { const c = await caches.open(k); total += (await c.keys()).length; }
    if (total >= 45) return { total, keys };
    await new Promise(r=>setTimeout(r,500));
  }
  const keys = await caches.keys(); let total=0;
  for (const k of keys) { const c = await caches.open(k); total += (await c.keys()).length; }
  return { total, keys };
})()`);
out.cacheContents = await p.eval(`(async () => {
  const keys = await caches.keys(); const detail = {};
  for (const k of keys) {
    const c = await caches.open(k); const reqs = await c.keys();
    detail[k] = { count: reqs.length, sample: reqs.slice(0,3).map(r=>r.url.replace(location.origin,'')), hasQuizQuery: reqs.some(r=>r.url.includes('mode=mock')), urls: reqs.map(r=>r.url.replace(location.origin + '/uk-theory-test/','')) };
  }
  return detail;
})()`);

// (a) offline reload home
await p.offline(true);
await p.send('Page.reload');
await sleep(2000);
out.offlineHomeReload = await p.eval(probe);
await p.screenshot('offline-home-reload-390');

// (b) offline navigate to mock quiz (query string)
await p.goto(BASE + 'pages/quiz.html?mode=mock', 1800);
out.offlineQuizMock = await p.eval(probe);
await p.screenshot('offline-quiz-mock-390');

// (b2) offline navigate to quiz without query
await p.goto(BASE + 'pages/quiz.html', 1800);
out.offlineQuizBare = await p.eval(probe);

// (c1) offline page never visited but precached: highway-code
await p.goto(BASE + 'pages/highway-code.html', 2200);
out.offlineHighwayNeverVisited = await p.eval(probe);
out.offlineHighwayRules = await p.eval(`({ rules: document.querySelectorAll('.hc-rule').length, count: (document.getElementById('hc-count')||{}).textContent, search: !!document.getElementById('hc-q') })`);
await p.screenshot('offline-highway-390');

// (c2) offline page never visited and not precached: query variant / nonexistent
await p.goto(BASE + 'pages/highway-code.html?utm=offline', 1500);
out.offlineHighwayQuery = await p.eval(probe);
await p.goto(BASE + 'pages/does-not-exist.html', 1500);
out.offline404Page = await p.eval(probe);

// offline home second reload / back online
await p.offline(false);
await p.goto(BASE, 1200);
out.backOnline = await p.eval(probe);

// deep link offline with hash
await p.offline(true);
await p.goto(BASE + 'pages/highway-code.html#rule-211', 2500);
out.offlineDeepLink = await p.eval(`({ url: location.href, title: document.title, rules: document.querySelectorAll('.hc-rule').length, rule211top: (()=>{const e=document.getElementById('rule-211');return e?+e.getBoundingClientRect().top.toFixed(1):null})(), firstVisible: (()=>{const v=[...document.querySelectorAll('.hc-rule')].find(e=>e.getBoundingClientRect().bottom>120);return v?v.id:null})(), scrollY: +scrollY.toFixed(0), h1: (document.querySelector('h1')||{}).textContent })`);
out.navTimingEntries = await p.eval(`performance.getEntriesByType('navigation').map(e=>({type:e.type, name:e.name}))`);

fs.writeFileSync(OUT + '/sw.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
await p.send('Browser.close'); browser.proc.kill();
