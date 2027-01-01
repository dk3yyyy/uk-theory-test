const { launch, navigate, evaluate, sleep } = require('./cdp');
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
const JS = `(() => {
  function rgb(s){ const m=s.match(/rgba?\\(([^)]+)\\)/); if(!m) return null; const p=m[1].split(',').map(parseFloat); return [p[0],p[1],p[2],p[3]===undefined?1:p[3]]; }
  function lum(c){ const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)}; return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]); }
  function ratio(a,b){ const l1=lum(a),l2=lum(b); return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05); }
  function bgOf(el){ let n=el.parentElement; while(n){ const c=rgb(getComputedStyle(n).backgroundColor); if(c&&c[3]>=1) return c; n=n.parentElement; } return [255,255,255,1]; }
  const sels=['.option-btn','.btn-hint','.btn-bookmark','.btn-next','.btn-theme','.btn.secondary','.btn.primary','.btn.ghost','.pill','.hc-search input','.hc-jump button','.stat-card','.lp-btn--quiet','.lp-btn--primary','.lp-card','.lp-theme','#hc-q','.toggle-track','.switch','input[type=checkbox]'];
  const out=[];
  for(const s of sels){ for(const el of document.querySelectorAll(s)){ if(el.offsetParent===null) continue; const cs=getComputedStyle(el); const bc=rgb(cs.borderTopColor); const bw=parseFloat(cs.borderTopWidth); const bg=bgOf(el); const own=rgb(cs.backgroundColor); const rr=bc&&bw>0? +ratio(bc,bg).toFixed(2):null; out.push({sel:s, tag:el.tagName, w:+el.getBoundingClientRect().width.toFixed(0), h:+el.getBoundingClientRect().height.toFixed(0), border:cs.borderTopWidth+' '+cs.borderTopColor, borderRatio:rr, bg:cs.backgroundColor, fg:cs.color, radius:cs.borderRadius}); break; } }
  return out;
})()`;
(async () => {
  const cdp = await launch();
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  const pages = [['landing',''],['quiz','pages/quiz.html?mode=practice'],['highway','pages/highway-code.html'],['dashboard','pages/dashboard.html'],['categories','pages/categories.html']];
  const all = {};
  for (const [name, path] of pages) {
    all[name] = {};
    for (const dark of [false, true]) {
      await navigate(cdp, BASE + path, 1600);
      await evaluate(cdp, `(() => { const s=JSON.parse(localStorage.getItem('clearway_uk')||'{}'); s.settings=Object.assign({},s.settings,{darkMode:${dark}}); localStorage.setItem('clearway_uk', JSON.stringify(s)); })()`);
      await navigate(cdp, BASE + path, 1900);
      await sleep(500);
      all[name][dark ? 'dark' : 'light'] = await evaluate(cdp, JS);
    }
  }
  console.log(JSON.stringify(all, null, 1));
  process.exit(0);
})();
