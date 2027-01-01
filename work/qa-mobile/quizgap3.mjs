import { launch, BASE, sleep } from './cdp.mjs';
const OUT = '/home/ubuntu/uk-theory-test/work/qa-mobile';
const b = await launch({ port: 9346, profile: OUT + '/profile-qg3' });
const p = await b.newPage();
await p.media('light'); await p.viewport(390, 844, true);
await p.goto(BASE + 'pages/quiz.html?mode=category&category=road-signs&count=31', 1600);
for (const y of [0, 60, 116]) {
  await p.eval(`window.scrollTo(0,${y})`); await sleep(300);
  console.log('scroll', y, await p.eval(`(() => {
    const nav=document.querySelector('.nav').getBoundingClientRect();
    const pr=document.querySelector('.sticky-progress').getBoundingClientRect();
    const band={t:nav.bottom,b:pr.top};
    const items=[];
    for (const el of document.querySelectorAll('#quiz-area *')) {
      const r=el.getBoundingClientRect();
      if (r.height>0 && r.bottom>band.t && r.top<band.b && [...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())) {
        items.push({tag:el.tagName,cls:String(el.className).slice(0,30),top:+r.top.toFixed(1),bottom:+r.bottom.toFixed(1),text:el.textContent.trim().replace(/\\s+/g,' ').slice(0,50)});
      }
    }
    return {scrollY:+scrollY.toFixed(0),navBottom:+nav.bottom.toFixed(1),progressTop:+pr.top.toFixed(1),gap:+(pr.top-nav.bottom).toFixed(1),bandText:items};
  })()`));
}
await p.send('Page.captureScreenshot', {format:'png'}).then(r=>{import('node:fs').then(fs=>fs.writeFileSync(OUT+'/shots/quiz-scroll116-390.png',Buffer.from(r.data,'base64')))});
await p.send('Browser.close'); b.proc.kill();
