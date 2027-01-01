import { launch, attach, newRec, goto, sleep, BASE, log, initOnce, EVIDENCE } from './qa.mjs';
const browser = await launch();
const page = await browser.newPage();
const rec = newRec(); attach(page, rec);
await initOnce(page);
await goto(page, BASE + 'pages/hazard.html');
await sleep(600);
const out = { clips: [] };
const box = await page.evaluate(() => { const r = document.querySelector('#stage').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
const clickStage = async () => { await page.mouse.click(box.x, box.y); await sleep(60); };
const hud = () => page.evaluate(() => ({ clip: document.querySelector('#hud-clip').textContent, clicks: document.querySelector('#hud-clicks').textContent, alarm: document.querySelector('#hud-clicks').classList.contains('alarm'), overlayHidden: document.querySelector('#overlay').classList.contains('hidden'), title: document.querySelector('#ov-title').textContent, text: document.querySelector('#ov-text').textContent, btn: document.querySelector('#ov-btn').textContent, results: document.querySelector('#results').innerText.replace(/\s+/g, ' '), bar: document.querySelector('#hud-bar').style.width }));

out.initial = await hud();
await page.evaluate(() => document.querySelector('#ov-btn').click());
await sleep(500);
out.afterStart = await hud();

for (let clip = 0; clip < 5; clip++) {
  const entry = { clip: clip + 1, hudAfterStart: await hud(), clicks: [], final: null };
  const started = Date.now();
  const wait = async (targetSec, fn) => { const ms = targetSec * 1000 - (Date.now() - started); if (ms > 0) await sleep(ms); await fn(); };
  if (clip === 0) {
    // six clicks, HUD each
    for (let k = 0; k < 6; k++) { await wait(0.4 + k * 0.25, clickStage); entry.clicks.push(await hud()); }
  } else if (clip === 1) {
    await wait(6.3, clickStage); entry.clicks.push(await hud());
  } else if (clip === 2) {
    // no clicks
  } else if (clip === 3) {
    await wait(0.9, clickStage); entry.clicks.push(await hud());
  } else if (clip === 4) {
    await wait(6.2, clickStage); entry.clicks.push(await hud());
  }
  // wait for clip end (14s) + result overlay
  const remain = 14500 - (Date.now() - started);
  if (remain > 0) await sleep(remain);
  await sleep(600);
  entry.final = await hud();
  await page.screenshot({ path: `${EVIDENCE}/shots/hazard-clip${clip + 1}.png` });
  out.clips.push(entry);
  // advance
  if (clip < 4) { await page.evaluate(() => document.querySelector('#ov-btn').click()); await sleep(400); }
}
// after last clip, ov button says See total
out.afterLast = await hud();
await page.screenshot({ path: `${EVIDENCE}/shots/hazard-total.png` });
await page.evaluate(() => document.querySelector('#ov-btn').click());
await sleep(400);
out.summary = await hud();
out.errors = rec;
log('08-hazard.json', out);
console.log(JSON.stringify(out, null, 2));
await browser.close();
