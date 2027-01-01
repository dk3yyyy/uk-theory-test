import { launch, BASE, sleep } from './cdp.mjs';
import fs from 'node:fs';
const OUT = '/home/ubuntu/uk-theory-test/work/qa-mobile';
const browser = await launch({ port: 9343, profile: OUT + '/profile-img' });
const p = await browser.newPage();
await p.media('light');
const slugs = fs.readdirSync('/home/ubuntu/uk-theory-test/assets/signs').filter(f => f.endsWith('.svg')).sort();
const out = { slugs: slugs.length };
for (const [w, h, mobile] of [[390, 844, true], [1280, 900, false]]) {
  const key = `${w}x${h}`;
  await p.viewport(w, h, mobile);
  await p.goto(BASE, 1500);
  out[key] = await p.eval(`(async () => {
    const hero = document.querySelector('.lp-sample-sign img');
    const hr = hero ? hero.getBoundingClientRect() : null;
    const list = ${JSON.stringify(slugs)}.map(f => new Promise(res => { const i = new Image(); i.onload = () => res({ f, ok: i.naturalWidth > 0, nw: i.naturalWidth, nh: i.naturalHeight }); i.onerror = () => res({ f, ok: false, nw: 0 }); i.src = 'assets/signs/' + f; }));
    const results = await Promise.all(list);
    return {
      hero: hero ? { src: hero.currentSrc.split('/').pop(), complete: hero.complete, nw: hero.naturalWidth, nh: hero.naturalHeight, r: { w: +hr.width.toFixed(1), h: +hr.height.toFixed(1), right: +hr.right.toFixed(1) }, inView: hr.right <= innerWidth } : null,
      signs: results, okCount: results.filter(r => r.ok).length, bad: results.filter(r => !r.ok), iw: innerWidth, overflow: document.documentElement.scrollWidth - innerWidth
    };
  })()`);
  // real quiz image test
  await p.goto(BASE + 'pages/quiz.html?mode=category&category=road-signs&count=31', 1500);
  out[key].quiz = await p.eval(`(async () => {
    const img = document.querySelector('#quiz-area img');
    if (!img) return { hasImg: false, text: document.querySelector('#quiz-area').innerText.slice(0,120) };
    await new Promise(r => { if (img.complete) r(); else { img.onload = r; img.onerror = r; } });
    const b = img.getBoundingClientRect();
    return { hasImg: true, src: img.getAttribute('src'), nw: img.naturalWidth, nh: img.naturalHeight, w: +b.width.toFixed(1), h: +b.height.toFixed(1), right: +b.right.toFixed(1), iw: innerWidth, overflow: document.documentElement.scrollWidth - innerWidth, qText: document.querySelector('#quiz-area').innerText.slice(0,160) };
  })()`);
}
fs.writeFileSync(OUT + '/images.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify({ ...out, '390x844': { ...out['390x844'], signs: undefined }, '1280x900': { ...out['1280x900'], signs: undefined } }, null, 2));
await p.send('Browser.close'); browser.proc.kill();
