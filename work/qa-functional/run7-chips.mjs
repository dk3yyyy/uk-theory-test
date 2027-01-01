import { launch, attach, newRec, goto, sleep, BASE, log, initOnce, EVIDENCE } from './qa.mjs';
const browser = await launch();
const page = await browser.newPage();
const rec = newRec(); attach(page, rec);
await initOnce(page);
await goto(page, BASE + 'pages/highway-code.html');
await sleep(600);
const out = { clicks: [] };
for (const i of [5, 8, 12]) {
  await page.evaluate((i) => document.querySelectorAll('#hc-jump button')[i].click(), i);
  await sleep(4000);
  out.clicks.push(await page.evaluate((i) => {
    const sec = document.querySelectorAll('.hc-section')[i];
    const nav = document.querySelector('.nav').getBoundingClientRect();
    const search = document.querySelector('.hc-search').getBoundingClientRect();
    const r = sec.getBoundingClientRect();
    const h2 = sec.querySelector('h2').getBoundingClientRect();
    const chip = document.querySelectorAll('#hc-jump button')[i];
    return {
      label: chip.textContent, active: chip.classList.contains('is-active'), title: sec.querySelector('h2').textContent,
      sectionTop: Math.round(r.top), h2Top: Math.round(h2.top), h2Bottom: Math.round(h2.bottom),
      navBottom: Math.round(nav.bottom), searchBottom: Math.round(search.bottom),
      headingHidden: h2.top < search.bottom, scrollY: Math.round(scrollY),
    };
  }, i));
  await page.screenshot({ path: `${EVIDENCE}/shots/hc-chip-${i}.png` });
}
// scroll a bit, check sticky search/nav stay and do not overlap content badly
out.errors = rec;
log('07-hc-chips.json', out);
console.log(JSON.stringify(out, null, 2));
await browser.close();
