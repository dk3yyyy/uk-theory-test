import { launch, BASE, sleep } from './cdp.mjs';
import fs from 'node:fs';

const OUT = '/home/ubuntu/uk-theory-test/work/qa-mobile';
const pages = [
  { name: 'home', url: BASE },
  { name: 'categories', url: BASE + 'pages/categories.html' },
  { name: 'quiz-practice', url: BASE + 'pages/quiz.html?mode=category&category=alertness&count=5', quiz: true },
  { name: 'quiz-mock', url: BASE + 'pages/quiz.html?mode=mock', quiz: true },
  { name: 'results', url: BASE + 'pages/results.html', results: true },
  { name: 'dashboard', url: BASE + 'pages/dashboard.html' },
  { name: 'hazard', url: BASE + 'pages/hazard.html' },
  { name: 'highway-code', url: BASE + 'pages/highway-code.html' }
];
const viewports = [
  { name: '390x844', w: 390, h: 844, mobile: true },
  { name: '768x1024', w: 768, h: 1024, mobile: false },
  { name: '1280x900', w: 1280, h: 900, mobile: false }
];

const measure = `(() => {
  const iw = innerWidth, de = document.documentElement;
  const rect = el => { const b = el.getBoundingClientRect(); return { x:+b.x.toFixed(1), y:+b.y.toFixed(1), w:+b.width.toFixed(1), h:+b.height.toFixed(1), top:+b.top.toFixed(1), bottom:+b.bottom.toFixed(1), left:+b.left.toFixed(1), right:+b.right.toFixed(1) }; };
  const visible = el => { if (!el.checkVisibility || !el.checkVisibility()) return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
  const label = el => (el.getAttribute('aria-label') || el.textContent || el.placeholder || el.id || el.className || el.tagName).trim().replace(/\\s+/g,' ').slice(0,60);

  // Overflow offenders (element edges past the viewport)
  const offenders = [...document.querySelectorAll('body *')].filter(el => {
    if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'LINK' || el.tagName === 'META') return false;
    if (!visible(el)) return false;
    const b = el.getBoundingClientRect();
    return b.right > iw + 1 || b.left < -1;
  }).slice(0, 30).map(el => ({ tag: el.tagName, cls: String(el.className).slice(0,60), id: el.id, text: label(el), r: rect(el), scrollW: el.scrollWidth, clientW: el.clientWidth, overflowX: getComputedStyle(el).overflowX }));

  const nav = document.querySelector('.nav, .lp-nav');
  const navInner = document.querySelector('.nav-inner, .lp-nav-inner');
  const navLinks = document.querySelector('.nav-links, .lp-links');
  const links = [...document.querySelectorAll('.nav-links a, .lp-links a')].map(a => ({ text: a.textContent.trim(), visible: visible(a), r: rect(a), withinViewport: (a.getBoundingClientRect().left >= 0 && a.getBoundingClientRect().right <= iw) }));
  const navInfo = nav ? {
    rect: rect(nav), position: getComputedStyle(nav).position, heightVar: getComputedStyle(de).getPropertyValue('--nav-height').trim(),
    navHVar: getComputedStyle(de).getPropertyValue('--nav-h').trim(),
    inner: navInner ? rect(navInner) : null,
    linksBox: navLinks ? { display: getComputedStyle(navLinks).display, rect: rect(navLinks), scrollW: navLinks.scrollWidth, clientW: navLinks.clientWidth, overflowX: getComputedStyle(navLinks).overflowX } : null,
    links,
    secondRow: links.filter(l => l.visible && l.r.top >= 40).length,
    allLinksVisible: links.length > 0 && links.every(l => l.visible && l.r.w > 0),
    logo: (() => { const el = document.querySelector('.nav-logo, .lp-brand'); return el ? { r: rect(el), visible: visible(el) } : null; })(),
    actions: [...document.querySelectorAll('.nav-actions, .lp-actions')].map(el => ({ r: rect(el), children: [...el.children].filter(visible).map(c => ({ tag: c.tagName, label: label(c), r: rect(c) })) }))
  } : null;

  // Touch targets (visible interactive controls)
  const sel = 'a, button, input, select, textarea, [role="button"]';
  const interactive = [...document.querySelectorAll(sel)].filter(visible).map(el => ({
    tag: el.tagName, cls: String(el.className).slice(0,50), text: label(el),
    type: el.getAttribute('type'), href: el.getAttribute('href'), r: rect(el),
    minDim: Math.min(el.getBoundingClientRect().width, el.getBoundingClientRect().height)
  }));
  const unique = [];
  const seen = new Set();
  for (const it of interactive) { const k = it.tag + '|' + it.cls + '|' + it.text + '|' + it.r.x + '|' + it.r.y; if (!seen.has(k)) { seen.add(k); unique.push(it); } }
  const under44 = unique.filter(i => i.r.w < 44 || i.r.h < 44);
  const under24 = unique.filter(i => i.r.w < 24 || i.r.h < 24);

  return {
    title: document.title, url: location.href, theme: de.getAttribute('data-theme'),
    iw, ih: innerHeight, scrollY: window.scrollY,
    doc: { scrollWidth: de.scrollWidth, clientWidth: de.clientWidth, bodyScrollWidth: document.body.scrollWidth, scrollHeight: de.scrollHeight },
    horizontalOverflow: de.scrollWidth - iw,
    offenders, nav: navInfo,
    interactiveCount: unique.length, under44, under24,
    headings: [...document.querySelectorAll('h1,h2')].filter(visible).slice(0,6).map(h => ({ tag: h.tagName, text: h.textContent.trim().slice(0,80), r: rect(h) }))
  };
})()`;

const browser = await launch({ port: 9334, profile: OUT + '/profile-layout' });
const p = await browser.newPage();
await p.media('light');
const results = {};

async function ensureTheme(theme) {
  const cur = await p.eval(`document.documentElement.getAttribute('data-theme')`);
  if (cur !== theme) {
    await p.eval(`(() => { const b = document.getElementById('btn-theme'); if (b) b.click(); return document.documentElement.getAttribute('data-theme'); })()`);
    await sleep(350);
  }
}

for (const vp of viewports) {
  await p.viewport(vp.w, vp.h, vp.mobile);
  results[vp.name] = {};
  for (const pg of pages) {
    await p.goto(pg.url, 1200);
    if (pg.results) {
      const noRes = await p.eval(`document.body.innerText.includes('No results to show')`);
      if (noRes) {
        await p.eval(`(() => {
          const q = (window.QUESTIONS && QUESTIONS[0]) || null;
          const payload = q ? { score: 4, totalQuestions: 5, timeTaken: 132, mode: 'category', passed: false,
            answers: [{ questionId: q.id, category: q.category, correct: false, chosen: 'A' }, { questionId: QUESTIONS[1].id, category: QUESTIONS[1].category, correct: true, chosen: QUESTIONS[1].correct }] } : { score: 0, totalQuestions: 0, answers: [] };
          sessionStorage.setItem('clearway_last_session', JSON.stringify(payload));
          return true;
        })()`);
        await p.goto(pg.url, 1200);
      }
    }
    results[vp.name][pg.name] = {};
    for (const theme of ['light', 'dark']) {
      await ensureTheme(theme);
      await p.eval(`window.scrollTo(0,0)`);
      await sleep(300);
      const m = await p.eval(measure);
      results[vp.name][pg.name][theme] = m;
      if (vp.name === '390x844') {
        await p.screenshot(`390-${pg.name}-${theme}`);
      }
      if (theme === 'light' && (pg.name === 'highway-code' || pg.name === 'home')) {
        await p.eval(`window.scrollTo(0, 400)`);
        await sleep(400);
        results[vp.name][pg.name].stickyScroll400 = await p.eval(`(() => {
          const g = el => { if (!el) return null; const b = el.getBoundingClientRect(); return {top:+b.top.toFixed(1),bottom:+b.bottom.toFixed(1),h:+b.height.toFixed(1)}; };
          return { nav: g(document.querySelector('.nav')), search: g(document.querySelector('.hc-search')), searchTop: document.querySelector('.hc-search') ? getComputedStyle(document.querySelector('.hc-search')).top : null, scrollY: window.scrollY };
        })()`);
        await p.eval(`window.scrollTo(0,0)`);
        await sleep(200);
      }
    }
  }
}
fs.writeFileSync(OUT + '/layout.json', JSON.stringify(results, null, 2));

// Summary
for (const vp of viewports) {
  for (const pg of pages) {
    for (const theme of ['light', 'dark']) {
      const m = results[vp.name][pg.name][theme];
      if (!m) continue;
      console.log(`${vp.name} ${pg.name} ${theme}: overflow=${m.horizontalOverflow} sw=${m.doc.scrollWidth}/${m.iw} under44=${m.under44.length} under24=${m.under24.length} navH=${m.nav ? m.nav.rect.h : '-'} secondRow=${m.nav ? m.nav.secondRow : '-'} off=${m.offenders.length}`);
    }
  }
}
await p.send('Browser.close');
browser.proc.kill();
