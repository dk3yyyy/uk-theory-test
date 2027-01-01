import { launch, BASE, sleep } from './cdp.mjs';
import fs from 'node:fs';
const OUT = '/home/ubuntu/uk-theory-test/work/qa-mobile';
const b = await launch({ port: 9352, profile: OUT + '/profile-results-live' });
const p = await b.newPage();
await p.media('light'); await p.viewport(390, 844, true);
await p.goto(BASE + 'pages/quiz.html?mode=category&category=alertness&count=1', 1500);
await p.eval(`document.querySelector('.option-btn').click()`); await sleep(600);
await p.eval(`(() => { const b = document.getElementById('btn-next'); if (b) b.click(); return !!b; })()`); await sleep(1500);
if (!(await p.eval(`!!document.querySelector('#results-hero')`))) {
  await p.eval(`(() => { const b = document.getElementById('btn-next'); if (b) b.click(); })()`); await sleep(1200);
}
const measure = `(() => {
  const iw = innerWidth, de = document.documentElement;
  const r = el => { const b=el.getBoundingClientRect(); return {w:+b.width.toFixed(1),h:+b.height.toFixed(1),x:+b.x.toFixed(1),y:+b.y.toFixed(1),right:+b.right.toFixed(1)}; };
  const vis = el => el.checkVisibility && el.checkVisibility() && el.getBoundingClientRect().width > 0;
  const inter = [...document.querySelectorAll('a,button,input,select')].filter(vis).map(el => ({tag:el.tagName, cls:String(el.className).slice(0,40), text:(el.getAttribute('aria-label')||el.textContent||'').trim().replace(/\\s+/g,' ').slice(0,50), r:r(el)})).filter(x => x.r.w < 44 || x.r.h < 44);
  const off = [...document.querySelectorAll('body *')].filter(el => vis(el) && el.getBoundingClientRect().right > iw + 1).length;
  return { url:location.href, title:document.title, h1:(document.querySelector('h1')||{}).textContent, theme:de.getAttribute('data-theme'), overflow:de.scrollWidth-iw, iw, scrollHeight:de.scrollHeight, offenders:off,
    navH: +document.querySelector('.nav').getBoundingClientRect().height.toFixed(1), navLinks:[...document.querySelectorAll('.nav-links a')].filter(vis).map(a=>a.textContent.trim()),
    under44: inter, resultsHero: !!document.querySelector('#results-hero'), heroText:(document.querySelector('#results-hero')?.innerText||'').slice(0,80) };
})()`;
const out = {};
for (const [w,h,m] of [[390,844,true],[768,1024,false],[1280,900,false]]) {
  await p.viewport(w,h,m); await sleep(300);
  out[w] = {};
  for (const theme of ['light','dark']) {
    const cur = await p.eval(`document.documentElement.getAttribute('data-theme')`);
    if (cur !== theme) { await p.eval(`document.getElementById('btn-theme').click()`); await sleep(400); }
    out[w][theme] = await p.eval(measure);
  }
  await p.screenshot(`390-results-live-${w===390?'390':w}`);
}
fs.writeFileSync(OUT + '/results-live.json', JSON.stringify(out,null,2));
for (const w of Object.keys(out)) console.log(w, Object.fromEntries(Object.entries(out[w]).map(([t,v])=>[t,{overflow:v.overflow,offenders:v.offenders,under44:v.under44.length,under24:v.under44.filter(x=>x.r.w<24||x.r.h<24).length,navLinks:v.navLinks,h1:v.h1}])));
await p.send('Browser.close'); b.proc.kill();
