import { launch, BASE, sleep } from './cdp.mjs';
import fs from 'node:fs';
const OUT = '/home/ubuntu/uk-theory-test/work/qa-mobile';
const browser = await launch({ port: 9336, profile: OUT + '/profile-read' });
const p = await browser.newPage();
await p.media('light');
await p.viewport(390, 844, true);
await p.goto(BASE + 'pages/highway-code.html', 1500);
const r = await p.eval(`(() => {
  const inp = document.getElementById('hc-q');
  const cs = getComputedStyle(inp);
  const cv = document.createElement('canvas').getContext('2d');
  cv.font = (cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily);
  const phW = cv.measureText(inp.placeholder).width;
  const innerW = inp.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
  const meta = document.querySelector('.hc-meta');
  const metaR = meta.getBoundingClientRect();
  const metaChildren = [...meta.children].map(s => { const b=s.getBoundingClientRect(); return { text: s.textContent.trim().slice(0,90), x:+b.x.toFixed(1), y:+b.y.toFixed(1), w:+b.width.toFixed(1), h:+b.height.toFixed(1), right:+b.right.toFixed(1) }; });
  const rules = [...document.querySelectorAll('.hc-rule')];
  const overflowRules = rules.filter(el => el.scrollWidth > el.clientWidth + 1).map(el => ({ id: el.id, scrollW: el.scrollWidth, clientW: el.clientWidth }));
  let worst = { over: 0 };
  rules.forEach(el => el.querySelectorAll('p, li, h2, .hc-rule-head').forEach(n => {
    const over = n.scrollWidth - n.clientWidth;
    if (over > worst.over) worst = { over, id: el.id, tag: n.tagName, text: n.textContent.trim().slice(0,100), scrollW: n.scrollWidth, clientW: n.clientWidth };
  }));
  const longRule = rules.map(el => ({ id: el.id, h: +el.getBoundingClientRect().height.toFixed(1), textLen: el.textContent.length })).sort((a,b)=>b.h-a.h).slice(0,3);
  const card = rules[10] ? rules[10].getBoundingClientRect() : null;
  const bodyCS = getComputedStyle(document.body);
  return {
    placeholder: inp.placeholder, placeholderPx: +phW.toFixed(1), inputInnerPx: +innerW.toFixed(1), placeholderClipped: phW > innerW,
    inputBox: { w: +inp.getBoundingClientRect().width.toFixed(1), h: +inp.getBoundingClientRect().height.toFixed(1), font: cs.fontSize, lineHeight: cs.lineHeight },
    meta: { w:+metaR.width.toFixed(1), h:+metaR.height.toFixed(1), scrollW: meta.scrollWidth, clientW: meta.clientWidth, children: metaChildren },
    rulesCount: rules.length, overflowRules, worst, longRule, sampleCardWidth: card ? +card.width.toFixed(1) : null,
    cardPadding: rules[0] ? getComputedStyle(rules[0]).padding : null,
    cardFont: rules[0] ? getComputedStyle(rules[0].querySelector('p')).fontSize : null,
    lineHeight: rules[0] ? getComputedStyle(rules[0].querySelector('p')).lineHeight : null,
    bodyFontSize: bodyCS.fontSize,
  };
})()`);
console.log(JSON.stringify(r, null, 2));
fs.writeFileSync(OUT + '/readability.json', JSON.stringify(r, null, 2));
// visual check at mid-scroll with query
await p.eval(`(() => { const i = document.getElementById('hc-q'); i.value='clearway'; i.dispatchEvent(new Event('input', {bubbles:true})); })()`);
await sleep(600);
await p.screenshot('hc-search-clearway-390');
await p.send('Browser.close'); browser.proc.kill();
