import { launch, attach, newRec, goto, sleep, BASE, log, initOnce, EVIDENCE } from './qa.mjs';
const browser = await launch();
const out = {};
const shots = EVIDENCE + '/shots';

async function measure(page) {
  return page.evaluate(() => {
    const nav = document.querySelector('.nav').getBoundingClientRect();
    const search = document.querySelector('.hc-search').getBoundingClientRect();
    return { navBottom: Math.round(nav.bottom), searchBottom: Math.round(search.bottom), navH: Math.round(nav.height), searchH: Math.round(search.height), scrollY: Math.round(scrollY), maxScroll: Math.round(document.documentElement.scrollHeight - innerHeight), hash: location.hash };
  });
}

// ---- loads & counts ----
{
  const page = await browser.newPage();
  const rec = newRec(); attach(page, rec);
  await initOnce(page);
  await goto(page, BASE + 'pages/highway-code.html');
  await sleep(700);
  out.load = await page.evaluate(() => {
    const rules = [...document.querySelectorAll('.hc-rule')];
    const ids = rules.map(r => r.id);
    return {
      rules: rules.length,
      uniqueIds: new Set(ids).size,
      countLabel: document.querySelector('#hc-count')?.textContent,
      sections: document.querySelectorAll('.hc-section').length,
      sectionTitles: [...document.querySelectorAll('.hc-section h2')].map(x => x.textContent),
      chips: [...document.querySelectorAll('#hc-jump button')].map(x => x.textContent),
      h1: rules.some(r => r.id === 'rule-H1'), h2: rules.some(r => r.id === 'rule-H2'), h3: rules.some(r => r.id === 'rule-H3'),
      ruleNums: [rules[0]?.querySelector('.hc-rule-num')?.textContent, rules[rules.length - 1]?.querySelector('.hc-rule-num')?.textContent],
      visibleRule: (() => { const r = document.querySelector('.hc-rule'); const b = r.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom) }; })(),
    };
  });

  // ---- search by number ----
  const searchFor = async (q) => {
    await page.evaluate((q) => { const el = document.querySelector('#hc-q'); el.value = q; el.dispatchEvent(new Event('input', { bubbles: true })); }, q);
    await sleep(350);
    return page.evaluate(() => ({
      count: document.querySelector('#hc-count')?.textContent,
      empty: document.querySelector('#hc-empty')?.hidden === false,
      nums: [...document.querySelectorAll('.hc-rule-num')].map(x => x.textContent).slice(0, 12),
      total: document.querySelectorAll('.hc-rule').length,
      sections: [...document.querySelectorAll('.hc-section h2')].map(x => x.textContent),
      firstText: document.querySelector('.hc-rule')?.innerText?.replace(/\s+/g, ' ').slice(0, 100),
    }));
  };
  out.search211 = await searchFor('211');
  out.searchZebra = await searchFor('zebra');
  out.searchZebraAllHaveWord = await page.evaluate(() => {
    const arts = [...document.querySelectorAll('.hc-rule')];
    return { total: arts.length, without: arts.filter(a => !/zebra/i.test(a.innerText)).length };
  });
  out.search269 = await searchFor('269');
  out.searchNone = await searchFor('zzzzqq');
  await page.screenshot({ path: `${shots}/hc-empty-search.png` });
  await page.evaluate(() => { const el = document.querySelector('#hc-q'); el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await sleep(300);
  out.searchCleared = await page.evaluate(() => ({ count: document.querySelector('#hc-count')?.textContent, total: document.querySelectorAll('.hc-rule').length, emptyHidden: document.querySelector('#hc-empty')?.hidden }));

  // ---- section jump chips ----
  const chipInfo = await page.evaluate(() => [...document.querySelectorAll('#hc-jump button')].map((b, i) => ({ i, label: b.textContent, sectionTitle: document.querySelectorAll('.hc-section')[i]?.querySelector('h2')?.textContent })));
  out.chips = chipInfo;
  const chipTargets = [5, 10, 14];
  out.chipClicks = [];
  for (const i of chipTargets) {
    await page.evaluate((i) => document.querySelectorAll('#hc-jump button')[i].click(), i);
    await sleep(900);
    const m = await page.evaluate((i) => {
      const sec = document.querySelectorAll('.hc-section')[i];
      const nav = document.querySelector('.nav').getBoundingClientRect();
      const search = document.querySelector('.hc-search').getBoundingClientRect();
      const r = sec.getBoundingClientRect();
      const chip = document.querySelectorAll('#hc-jump button')[i];
      return { label: chip.textContent, active: chip.classList.contains('is-active'), sectionTitle: sec.querySelector('h2').textContent, top: Math.round(r.top), navBottom: Math.round(nav.bottom), searchBottom: Math.round(search.bottom), scrollY: Math.round(scrollY), firstRuleTop: Math.round(sec.querySelector('.hc-rule').getBoundingClientRect().top), q: document.querySelector('#hc-q').value };
    }, i);
    out.chipClicks.push(m);
  }
  await page.screenshot({ path: `${shots}/hc-chip-jump.png` });
  // chip after filtering
  await searchFor('zebra');
  await page.evaluate(() => document.querySelectorAll('#hc-jump button')[7].click());
  await sleep(900);
  out.chipAfterSearch = await page.evaluate(() => ({ q: document.querySelector('#hc-q').value, count: document.querySelector('#hc-count').textContent, activeChip: document.querySelector('#hc-jump .is-active')?.textContent, scrollY: Math.round(scrollY) }));
  out.errors = rec;
  await page.close();
}

// ---- deep links ----
for (const rule of ['211', '307', 'H1', 'H3', '269']) {
  const page = await browser.newPage();
  const rec = newRec(); attach(page, rec);
  await initOnce(page);
  await goto(page, BASE + `pages/highway-code.html#rule-${rule}`);
  await sleep(2200);
  const res = await page.evaluate((rule) => {
    const el = document.getElementById('rule-' + rule);
    const nav = document.querySelector('.nav').getBoundingClientRect();
    const search = document.querySelector('.hc-search').getBoundingClientRect();
    const r = el?.getBoundingClientRect();
    const visible = r ? r.top < innerHeight && r.bottom > 0 : false;
    return {
      hash: location.hash, found: !!el, ruleText: el?.querySelector('.hc-rule-num')?.textContent,
      ruleTop: r ? Math.round(r.top) : null, ruleBottom: r ? Math.round(r.bottom) : null,
      navBottom: Math.round(nav.bottom), searchBottom: Math.round(search.bottom),
      headerOverlap: r ? r.top < search.bottom : null,
      visible, scrollY: Math.round(scrollY), maxScroll: Math.round(document.documentElement.scrollHeight - innerHeight),
      targetStyled: el?.matches(':target'), viewportH: innerHeight,
    };
  }, rule);
  await page.screenshot({ path: `${shots}/hc-deeplink-${rule}.png` });
  // reload in place
  await page.reload({ waitUntil: 'networkidle2' });
  await sleep(2200);
  const afterReload = await page.evaluate((rule) => {
    const el = document.getElementById('rule-' + rule);
    const search = document.querySelector('.hc-search').getBoundingClientRect();
    const r = el?.getBoundingClientRect();
    return { hash: location.hash, ruleTop: r ? Math.round(r.top) : null, searchBottom: Math.round(search.bottom), visible: r ? r.top < innerHeight && r.bottom > 0 : false, scrollY: Math.round(scrollY) };
  }, rule);
  // back/forward with hash changes
  await page.evaluate(() => { location.hash = '#rule-100'; });
  await sleep(900);
  const h100 = await page.evaluate(() => ({ hash: location.hash, top: Math.round(document.getElementById('rule-100').getBoundingClientRect().top), searchBottom: Math.round(document.querySelector('.hc-search').getBoundingClientRect().bottom) }));
  await page.evaluate(() => { location.hash = '#rule-200'; });
  await sleep(900);
  const h200 = await page.evaluate(() => ({ hash: location.hash, top: Math.round(document.getElementById('rule-200').getBoundingClientRect().top) }));
  await page.goBack(); await sleep(900);
  const back = await page.evaluate(() => ({ hash: location.hash, top: Math.round(document.getElementById('rule-100').getBoundingClientRect().top), searchBottom: Math.round(document.querySelector('.hc-search').getBoundingClientRect().bottom) }));
  await page.goForward(); await sleep(900);
  const fwd = await page.evaluate(() => ({ hash: location.hash, top: Math.round(document.getElementById('rule-200').getBoundingClientRect().top) }));
  out['deep' + rule] = { ...res, afterReload, h100, h200, back, fwd, errors: rec };
  await page.close();
}

// ---- citation click then browser back/forward ----
{
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const rec = newRec(); attach(page, rec);
  await initOnce(page, { progress: {}, bookmarks: ['Q063'], settings: { darkMode: false, autoAdvance: false, timerEnabled: true }, sessions: [] });
  await goto(page, BASE + 'pages/quiz.html?mode=bookmarks');
  await sleep(500);
  await page.evaluate(() => document.querySelector('.option-btn[data-letter="A"]').click());
  await sleep(350);
  await page.evaluate(() => document.querySelector('.hc-rule a').click());
  await page.waitForFunction(() => location.pathname.endsWith('highway-code.html'), { timeout: 15000 });
  await sleep(2200);
  const landed = await page.evaluate(() => ({ hash: location.hash, url: location.href }));
  await page.goBack({ waitUntil: 'networkidle2' }); await sleep(900);
  const back = await page.evaluate(() => ({ url: location.href, title: document.title, hasQuestion: !!document.querySelector('.question-text'), count: document.querySelector('.quiz-count')?.textContent }));
  await page.goForward({ waitUntil: 'networkidle2' }); await sleep(1800);
  const fwd = await page.evaluate(() => {
    const el = document.getElementById('rule-211');
    return { url: location.href, hash: location.hash, top: el ? Math.round(el.getBoundingClientRect().top) : null, searchBottom: Math.round(document.querySelector('.hc-search').getBoundingClientRect().bottom) };
  });
  out.citationBack = { landed, back, fwd, errors: rec };
  await page.close();
}
await browser.close();
log('06-highway.json', out);
console.log(JSON.stringify(out, null, 2));
