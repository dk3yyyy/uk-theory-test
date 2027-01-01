import { launch, BASE, sleep } from './cdp.mjs';
const OUT = '/home/ubuntu/uk-theory-test/work/qa-mobile';
const browser = await launch({ port: 9337, profile: OUT + '/profile-gap' });
const p = await browser.newPage();
await p.media('light');
await p.viewport(390, 844, true);
await p.goto(BASE + 'pages/quiz.html?mode=category&category=alertness&count=5', 1200);
await p.scrollTo(700);
console.log(await p.eval(`(() => {
  const at = (x,y) => { const el = document.elementFromPoint(x,y); let out=[]; let e=el; for(let i=0;i<3&&e;i++){out.push({tag:e.tagName, cls:String(e.className).slice(0,50), id:e.id, text:(e.textContent||'').trim().slice(0,50)}); e=e.parentElement;} return out; };
  return { y70: at(195,70), y85: at(195,85), y97: at(195,97), y110: at(195,110), scrollY: scrollY };
})()`));
await p.screenshot('gap-quiz-390');
// crop via CDP screenshot clip
const r = await p.send('Page.captureScreenshot', { format:'png', clip:{x:0,y:0,width:390,height:140,scale:1} });
import fs from 'node:fs';
fs.writeFileSync(OUT + '/shots/gap-quiz-390-crop.png', Buffer.from(r.data,'base64'));
await p.send('Browser.close'); browser.proc.kill();
