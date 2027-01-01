// In-page functions injected for audit
const AUDIT_JS = String.raw`
(() => {
  const PAGES = null;
  function rgb(s){ const m = s.match(/rgba?\(([^)]+)\)/); if(!m) return null; const p = m[1].split(',').map(x=>parseFloat(x)); return [p[0],p[1],p[2],p[3]===undefined?1:p[3]]; }
  function lum(c){ const f = v => { v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }; return 0.2126*f(c[0])+0.7152*f(c[1])+0.0722*f(c[2]); }
  function ratio(a,b){ const l1=lum(a), l2=lum(b); return (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05); }
  function blend(fg,bg){ const a=fg[3]; return [fg[0]*a+bg[0]*(1-a), fg[1]*a+bg[1]*(1-a), fg[2]*a+bg[2]*(1-a), 1]; }
  function effBg(el){
    const stack=[]; let n=el;
    while(n && n.nodeType===1){ const c=rgb(getComputedStyle(n).backgroundColor); if(c && c[3]>0) stack.push(c); if(c && c[3]>=1) break; n=n.parentElement; }
    let base=[255,255,255,1];
    // find opaque bottom
    if(stack.length && stack[stack.length-1][3]>=1) base=stack.pop();
    else { const h=rgb(getComputedStyle(document.documentElement).backgroundColor); base = (h&&h[3]>=1)?h:[255,255,255,1]; }
    for(let i=stack.length-1;i>=0;i--) base=blend(stack[i],base);
    return base;
  }
  function sel(el){ let s=el.tagName.toLowerCase(); if(el.id) s+='#'+el.id; const cl=[...el.classList].slice(0,3); if(cl.length) s+='.'+cl.join('.'); return s; }
  function visible(el){ const r=el.getBoundingClientRect(); const cs=getComputedStyle(el); return r.width>1&&r.height>1&&cs.visibility!=='hidden'&&cs.display!=='none'&&cs.opacity!=='0'; }

  const out = { contrast: [], small: [] };
  // Text contrast: elements with direct text
  const all=[...document.querySelectorAll('body *')];
  for(const el of all){
    if(!visible(el)) continue;
    if(['SCRIPT','STYLE','NOSCRIPT','CANVAS'].includes(el.tagName)) continue;
    if(el.closest('canvas')) continue;
    const own=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim();
    if(!own) continue;
    const cs=getComputedStyle(el);
    const fg=rgb(cs.color); if(!fg) continue;
    const bg=effBg(el);
    const fgc=blend(fg,bg);
    const r=ratio(fgc,bg);
    const fs=parseFloat(cs.fontSize), fw=parseInt(cs.fontWeight)||400;
    const large = fs>=24 || (fs>=18.66 && fw>=700);
    const need = large?3:4.5;
    if(r < need) out.contrast.push({sel:sel(el), text:own.slice(0,50), color:cs.color, bg:'rgb('+bg.slice(0,3).map(Math.round).join(',')+')', ratio:+r.toFixed(2), fs, fw, large});
  }
  // placeholder contrast
  for(const el of document.querySelectorAll('input[placeholder],textarea[placeholder]')){
    if(!visible(el)) continue;
    const cs=getComputedStyle(el,'::placeholder');
    let col=rgb(cs.color); if(!col) continue;
    const bg=effBg(el); const r=ratio(blend(col,bg),bg);
    if(r<4.5) out.contrast.push({sel:sel(el)+'::placeholder', text:el.placeholder.slice(0,40), color:cs.color, bg:'rgb('+bg.slice(0,3).map(Math.round).join(',')+')', ratio:+r.toFixed(2), fs:parseFloat(getComputedStyle(el).fontSize), large:false});
  }
  // anchors/buttons contrast even without direct text? skip
  // Touch targets
  for(const el of document.querySelectorAll('a,button,input,select,textarea,[role=button],[tabindex]')){
    if(!visible(el)) continue;
    const r=el.getBoundingClientRect();
    if(r.width<24 || r.height<24) out.small.push({sel:sel(el), text:(el.getAttribute('aria-label')||el.textContent||'').trim().slice(0,40), w:+r.width.toFixed(1), h:+r.height.toFixed(1)});
  }
  return out;
})()
`;

const SEM_JS = String.raw`
(() => {
  const pick = (s)=>[...document.querySelectorAll(s)];
  const headings = pick('h1,h2,h3,h4,h5,h6').filter(e=>e.offsetParent!==null || getComputedStyle(e).display!=='none').map(e=>({tag:e.tagName, text:e.textContent.trim().slice(0,80)}));
  const navs = pick('nav').map(n=>({label:n.getAttribute('aria-label'), links:pick.call? null:null}));
  const navData = pick('nav').map(n=>({label:n.getAttribute('aria-label'), id:n.id, links:[...n.querySelectorAll('a')].map(a=>({text:a.textContent.trim().slice(0,30), href:a.getAttribute('href'), ariaCurrent:a.getAttribute('aria-current'), active:a.classList.contains('active')}))}));
  const imgs = pick('img').map(i=>({src:i.getAttribute('src'), alt:i.getAttribute('alt'), role:i.getAttribute('role'), w:i.naturalWidth, h:i.naturalHeight}));
  const btns = pick('button').map(b=>({text:b.textContent.trim().replace(/\s+/g,' ').slice(0,40), ariaLabel:b.getAttribute('aria-label'), type:b.getAttribute('type'), id:b.id, disabled:b.disabled}));
  const inputs = pick('input,select,textarea').map(i=>({id:i.id, type:i.type, name:i.name||i.getAttribute('aria-label'), labels:[...i.labels||[]].map(l=>l.textContent.trim().slice(0,60)), labelledby:i.getAttribute('aria-labelledby'), placeholder:i.getAttribute('placeholder')}));
  const live = pick('[aria-live],[role=alert],[role=status]').map(e=>({tag:e.tagName, id:e.id, cls:e.className, live:e.getAttribute('aria-live'), role:e.getAttribute('role'), text:e.textContent.trim().slice(0,40)}));
  const landmarks = {header:pick('header').length, main:pick('main').length, nav:pick('nav').length, footer:pick('footer').length, headerRole:pick('[role=banner]').length, mainRole:pick('[role=main]').length};
  const skip = pick('a[href^="#"]').map(a=>({text:a.textContent.trim().slice(0,40), href:a.getAttribute('href'), cls:a.className}));
  return {lang:document.documentElement.lang, title:document.title, h1Count:pick('h1').length, headings, navData, imgs, btns, inputs, live, landmarks, skip, bodyChildren:[...document.body.children].map(e=>e.tagName+'.'+e.className).slice(0,10)};
})()
`;
module.exports = { AUDIT_JS, SEM_JS };
