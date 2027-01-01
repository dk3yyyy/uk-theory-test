import { launch, BASE, sleep } from './cdp.mjs';
import fs from 'node:fs';
const OUT = '/home/ubuntu/uk-theory-test/work/qa-mobile';
const profile = OUT + '/profile-sw2';
const probe = `(() => ({
  url: location.href, title: document.title,
  h1: (document.querySelector('h1') || {}).textContent?.trim().slice(0,80),
  home: !!document.querySelector('.lp-hero'), quiz: !!document.querySelector('#quiz-area'), hc: !!document.getElementById('hc-list'),
  rules: document.querySelectorAll('.hc-rule').length,
  navLinks: [...document.querySelectorAll('.nav-links a, .lp-links a')].filter(a=>a.checkVisibility()).map(a=>a.textContent.trim()),
  heroImg: (() => { const i=document.querySelector('.lp-sample-sign img'); return i?{src:i.currentSrc.split('/').pop(), nat:i.naturalWidth}:null })(),
  quizText: (document.querySelector('#quiz-area')?.innerText || '').trim().slice(0,120),
  bodyText: document.body.innerText.trim().slice(0,120)
}))()`;
const out = {};

// ---------- Phase 1: online, install SW ----------
{
  const b = await launch({ port: 9340, profile });
  const p = await b.newPage();
  await p.media('light'); await p.viewport(390, 844, true);
  await p.goto(BASE, 2000);
  out.phase1Online = await p.eval(probe);
  out.caches = await p.eval(`(async () => {
    const reg = await navigator.serviceWorker.ready;
    let total = 0;
    for (let i = 0; i < 60; i++) {
      const keys = await caches.keys(); total = 0;
      for (const k of keys) total += (await (await caches.open(k)).keys()).length;
      if (total >= 45) break;
      await new Promise(r => setTimeout(r, 500));
    }
    const keys = await caches.keys(); const detail = {};
    for (const k of keys) { const c = await caches.open(k); const reqs = await c.keys(); detail[k] = { count: reqs.length, urls: reqs.map(r => r.url.replace(location.origin + '/uk-theory-test/', '')) }; }
    return { scope: reg.scope, controller: !!navigator.serviceWorker.controller, total, detail };
  })()`);
  out.cacheCaptureNote = 'written before offline';
  fs.writeFileSync(OUT + '/sw2_phase1.json', JSON.stringify(out, null, 2));
  await p.send('Browser.close');
  await sleep(1500);
  b.proc.kill();
  await sleep(800);
}

// ---------- Phase 2: offline via dead proxy, same profile ----------
{
  const b = await launch({ port: 9341, profile, keepProfile: true, extraArgs: ['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=<-loopback>'] });
  const p = await b.newPage();
  await p.media('light'); await p.viewport(390, 844, true);
  // First navigation offline: home was the start_url and SW-controlled.
  await p.goto(BASE, 2500);
  out.offlineHomeReload = await p.eval(probe);
  out.offlineFetchProbe = await p.eval(`fetch(location.origin + '/uk-theory-test/data/questions.json?probe=' + Date.now(), {cache:'no-store'}).then(async r => r.status + ' ' + (await r.text()).slice(0,40)).catch(e => 'ERR ' + e.message)`);
  await p.screenshot('offline-proxy-home-390');

  await p.goto(BASE + 'pages/quiz.html?mode=mock', 2500);
  out.offlineQuizMock = await p.eval(probe);
  await p.screenshot('offline-proxy-quiz-mock-390');

  await p.goto(BASE + 'pages/quiz.html', 2000);
  out.offlineQuizBare = await p.eval(probe);

  await p.goto(BASE + 'pages/highway-code.html', 2500);
  out.offlineHighwayNeverVisited = await p.eval(probe);
  await p.screenshot('offline-proxy-highway-390');

  await p.goto(BASE + 'pages/highway-code.html?utm=offline', 2000);
  out.offlineHighwayQuery = await p.eval(probe);

  await p.goto(BASE + 'pages/does-not-exist.html', 2000);
  out.offline404 = await p.eval(probe);
  await p.screenshot('offline-proxy-404-390');

  await p.goto(BASE + 'pages/highway-code.html#rule-211', 2800);
  out.offlineDeepLink211 = await p.eval(`({ ...(${probe}), hash: location.hash, rule211top: (()=>{const e=document.getElementById('rule-211'); return e ? +e.getBoundingClientRect().top.toFixed(1) : null})(), scrollY: +scrollY.toFixed(0), nav: (()=>{const e=document.querySelector('.nav');const r=e.getBoundingClientRect();return {h:+r.height.toFixed(1),bottom:+r.bottom.toFixed(1)}})(), searchBottom: (()=>{const e=document.querySelector('.hc-search');return e?+e.getBoundingClientRect().bottom.toFixed(1):null})() })`);

  out.cachesAfterOffline = await p.eval(`(async () => { const keys = await caches.keys(); const d = {}; for (const k of keys) { const c = await caches.open(k); const r = await c.keys(); d[k] = { count: r.length, hasQuizQuery: r.some(x => x.url.includes('mode=mock')) }; } return d; })()`);
  await p.send('Browser.close'); b.proc.kill();
}
fs.writeFileSync(OUT + '/sw2.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
