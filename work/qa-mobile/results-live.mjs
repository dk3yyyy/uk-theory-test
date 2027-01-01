import { launch, BASE, sleep } from './cdp.mjs';
import fs from 'node:fs';
const OUT = '/home/ubuntu/uk-theory-test/work/qa-mobile';
const b = await launch({ port: 9347, profile: OUT + '/profile-results-live' });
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
  return { url:location.href, title:document.title, h1:(document.querySelector('h1')||{}).textContent, overflow:de.scrollWidth-iw, iw, scrollHeight:de.scrollHeight,
    navH: +document.querySelector('.nav').getBoundingClientRect().height.toFixed(1), navLinks:[...document.querySelectorAll('.nav-links a')].filter(vis).map(a=>a.textContent.trim()),
    under44: inter, resultsHero: !!document.querySelector('#results-hero'), heroText:(document.querySelector('#results-hero')?.innerText||'').slice(0,80) };
})()`;
const out = {};
out.light = await p.eval(measure);
await p.screenshot('390-results-live-light');
await p.eval(`document.getElementById('btn-theme').click()`); await sleep(400);
out.dark = await p.eval(measure);
await p.screenshot('390-results-live-dark');
fs.writeFileSync(OUT + '/results-live.json', JSON.stringify(out,null,2));
console.log(JSON.stringify(out,null,2));
await p.send('Browser.close'); b.proc.kill();
