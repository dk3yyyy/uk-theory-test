import { launch, BASE, sleep } from './cdp.mjs';
const OUT = '/home/ubuntu/uk-theory-test/work/qa-mobile';
const b = await launch({ port: 9345, profile: OUT + '/profile-qg2' });
const p = await b.newPage();
await p.media('light'); await p.viewport(390, 844, true);
await p.goto(BASE + 'pages/quiz.html?mode=category&category=road-signs&count=31', 1600);
console.log('doc', await p.eval(`({h:document.documentElement.scrollHeight, ih:innerHeight, nav:document.querySelector('.nav').offsetHeight, progressTop:+document.querySelector('.sticky-progress').getBoundingClientRect().top.toFixed(1)})`));
await p.eval(`window.scrollTo(0,400)`); await sleep(500);
console.log(await p.eval(`(() => {
  const pr=document.querySelector('.sticky-progress').getBoundingClientRect(); const nav=document.querySelector('.nav').getBoundingClientRect();
  const at=(x,y)=>{const e=document.elementFromPoint(x,y);return e?{tag:e.tagName,cls:String(e.className).slice(0,40),text:(e.innerText||e.textContent||'').trim().slice(0,60)}:null};
  return {scrollY, navBottom:+nav.bottom.toFixed(1), progressTop:+pr.top.toFixed(1), gap:+ (pr.top-nav.bottom).toFixed(1), y70:at(195,70), y85:at(195,85), y95:at(195,95)};
})()`));
await p.screenshot('quiz-gap-scrolled-390');
const r = await p.send('Page.captureScreenshot', {format:'png', clip:{x:0,y:0,width:390,height:180,scale:1}});
import fs from 'node:fs'; fs.writeFileSync(OUT+'/shots/quiz-gap-scrolled-crop-390.png', Buffer.from(r.data,'base64'));
await p.send('Browser.close'); b.proc.kill();
