import { launch, BASE, sleep } from './cdp.mjs';
import fs from 'node:fs';
const OUT = '/home/ubuntu/uk-theory-test/work/qa-mobile';
const browser = await launch({ port: 9335, profile: OUT + '/profile-sticky' });
const p = await browser.newPage();
await p.media('light');
const out = {};
const rects = `(() => {
  const g = s => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { top:+b.top.toFixed(2), bottom:+b.bottom.toFixed(2), h:+b.height.toFixed(2), position: cs.position, zIndex: cs.zIndex, topCss: cs.top, display: cs.display }; };
  return { scrollY: +scrollY.toFixed(1), nav: g('.nav'), progress: g('.sticky-progress'), progressFill: g('#sticky-progress-fill'), search: g('.hc-search'), quizTop: g('.quiz-top-bar'), qcard: g('.q-card, .quiz-card'), hcList: g('#hc-list'), rule: g('#rule-211'), firstRule: (() => { const el = document.querySelector('.hc-rule'); if (!el) return null; const b=el.getBoundingClientRect(); return { id: el.id, top:+b.top.toFixed(1), bottom:+b.bottom.toFixed(1), text: el.textContent.trim().slice(0,40) }; })(), rule211: (() => { const el=document.getElementById('rule-211'); if(!el) return null; const b=el.getBoundingClientRect(); return { top:+b.top.toFixed(1), bottom:+b.bottom.toFixed(1), h:+b.height.toFixed(1) }; })(), iw: innerWidth, ih: innerHeight };
})()`;

for (const [w, h, mobile] of [[390, 844, true], [768, 1024, false], [1280, 900, false]]) {
  const key = `${w}x${h}`;
  out[key] = {};
  await p.viewport(w, h, mobile);

  // ---- quiz (mock is the heavier layout, practice same shell) ----
  await p.goto(BASE + 'pages/quiz.html?mode=category&category=alertness&count=5', 1200);
  out[key].quizTop0 = await p.eval(rects);
  await p.scrollTo(700);
  out[key].quizScroll700 = await p.eval(rects);
  await p.screenshot(`sticky-quiz-${key}`);

  // ---- highway code, normal scroll ----
  await p.goto(BASE + 'pages/highway-code.html', 1400);
  out[key].hcTop0 = await p.eval(rects);
  await p.scrollTo(1200);
  out[key].hcScroll1200 = await p.eval(rects);
  out[key].hcSearchInfo = await p.eval(`(() => {
    const inp = document.getElementById('hc-q'); const b = inp.getBoundingClientRect(); const cs = getComputedStyle(inp);
    return { rect: {w:+b.width.toFixed(1),h:+b.height.toFixed(1),top:+b.top.toFixed(1)}, fontSize: cs.fontSize, padding: cs.padding, placeholder: inp.placeholder, clientW: inp.clientWidth, scrollW: inp.scrollWidth, value: inp.value };
  })()`);
  await p.screenshot(`sticky-hc-${key}`);
  // Focused search + type to see jump/search behaviour
  await p.eval(`(() => { const i = document.getElementById('hc-q'); i.focus(); i.value='zebra'; i.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  await sleep(500);
  out[key].hcSearchZebra = await p.eval(`(() => ({ count: document.getElementById('hc-count').textContent, cards: document.querySelectorAll('.hc-rule').length }))()`);
  await p.eval(`(() => { const i = document.getElementById('hc-q'); i.value=''; i.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  await sleep(400);

  // ---- highway code deep link (fresh navigation) ----
  await p.goto(BASE + 'pages/highway-code.html#rule-211', 2600);
  out[key].deepLink211 = await p.eval(rects);
  out[key].deepLinkFirstVisible = await p.eval(`(() => {
    const innerH = innerHeight;
    const vis = [...document.querySelectorAll('.hc-rule')].filter(el => { const b=el.getBoundingClientRect(); return b.bottom > 0 && b.top < innerH; });
    return { count: vis.length, first: vis[0] ? { id: vis[0].id, top:+vis[0].getBoundingClientRect().top.toFixed(1) } : null, hash: location.hash, scrollY: +scrollY.toFixed(1) };
  })()`);
  await p.screenshot(`deeplink-211-${key}`);
}
fs.writeFileSync(OUT + '/sticky.json', JSON.stringify(out, null, 2));
for (const k of Object.keys(out)) {
  const v = out[k];
  console.log('====', k);
  console.log('quiz top0 nav', v.quizTop0.nav, '\nprogress', v.quizTop0.progress);
  console.log('quiz scrolled nav', v.quizScroll700.nav, '\nprogress', v.quizScroll700.progress);
  console.log('hc scroll nav', v.hcScroll1200.nav, '\nsearch', v.hcScroll1200.search);
  console.log('hc searchInfo', v.hcSearchInfo);
  console.log('hc zebra', v.hcSearchZebra);
  console.log('deep211 rule', v.deepLink211.rule211, 'first', v.deepLink211.firstRule, 'nav', v.deepLink211.nav, 'search', v.deepLink211.search);
  console.log('deep first visible', v.deepLinkFirstVisible);
}
await p.send('Browser.close');
browser.proc.kill();
