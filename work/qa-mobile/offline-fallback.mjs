import { launch, BASE, sleep } from './cdp.mjs';
import fs from 'node:fs';
const OUT = '/home/ubuntu/uk-theory-test/work/qa-mobile';
const b = await launch({ port: 9342, profile: OUT + '/profile-sw2', keepProfile: true, extraArgs: ['--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=<-loopback>'] });
const p = await b.newPage();
await p.media('light'); await p.viewport(390, 844, true);
await p.goto(BASE + 'pages/quiz.html?mode=mock', 2500);
const r = await p.eval(`(() => {
  const link = document.querySelector('link[rel=stylesheet]');
  const probe = (href) => { let status='?'; const x=new XMLHttpRequest(); try { x.open('GET', href, false); x.send(); status=x.status; } catch(e) { status='ERR'; } return status; };
  return {
    url: location.href, title: document.title, home: !!document.querySelector('.lp-hero'),
    stylesheetHref: link ? link.href : null,
    stylesheetStatus: link ? probe(link.href) : null,
    sheets: [...document.styleSheets].map(s => ({href:s.href, rules:(()=>{try{return s.cssRules.length}catch{return 'x'}})()})),
    bodyBg: getComputedStyle(document.body).backgroundColor, bodyFont: getComputedStyle(document.body).fontFamily,
    h1Font: (()=>{const h=document.querySelector('h1'); return h?getComputedStyle(h).fontFamily:null})(),
    navLinkHrefs: [...document.querySelectorAll('a')].filter(a=>a.checkVisibility()).slice(0,12).map(a=>({t:a.textContent.trim().slice(0,25), href:a.getAttribute('href'), resolved:a.href})),
    scriptSrcs: [...document.scripts].map(s=>s.getAttribute('src')),
    imgs: [...document.images].slice(0,4).map(i=>({src:i.getAttribute('src'), nat:i.naturalWidth, complete:i.complete})),
    themeToggle: !!document.getElementById('btn-theme'),
    bodyText: document.body.innerText.slice(0,200)
  };
})()`);
console.log(JSON.stringify(r, null, 2));
fs.writeFileSync(OUT + '/offline-fallback-dom.json', JSON.stringify(r, null, 2));
await p.screenshot('offline-fallback-home-at-quiz-url-390');
await p.send('Browser.close'); b.proc.kill();
