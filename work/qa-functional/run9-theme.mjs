import { launch, attach, newRec, goto, sleep, BASE, log, EVIDENCE } from './qa.mjs';
const browser = await launch();
const out = {};

async function freshPage(darkScheme) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const rec = newRec(); attach(page, rec);
  const cdp = await page.createCDPSession();
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: darkScheme ? 'dark' : 'light' }] });
  return { ctx, page, rec, cdp };
}

// ---- OS dark, fresh profile: all pages ----
{
  const { ctx, page, rec } = await freshPage(true);
  const pages = ['', 'pages/categories.html', 'pages/quiz.html?category=alertness&count=5', 'pages/results.html', 'pages/dashboard.html', 'pages/hazard.html', 'pages/highway-code.html'];
  const perPage = {};
  for (const p of pages) {
    await goto(page, BASE + p);
    await sleep(600);
    perPage[p || 'home'] = await page.evaluate(() => ({
      theme: document.documentElement.getAttribute('data-theme'),
      bg: getComputedStyle(document.body).backgroundColor,
      color: getComputedStyle(document.body).color,
      stored: localStorage.getItem('clearway_uk'),
      btn: document.querySelector('#btn-theme')?.getAttribute('aria-label'),
    }));
  }
  out.osDarkFresh = perPage;
  await goto(page, BASE);
  await sleep(500);
  await page.screenshot({ path: `${EVIDENCE}/shots/theme-osdark-home.png` });
  out.osDarkErrors = rec;
  await ctx.close();
}

// ---- OS light, fresh profile ----
{
  const { ctx, page } = await freshPage(false);
  await goto(page, BASE);
  await sleep(500);
  out.osLightFresh = await page.evaluate(() => ({ theme: document.documentElement.getAttribute('data-theme'), bg: getComputedStyle(document.body).backgroundColor }));
  await page.screenshot({ path: `${EVIDENCE}/shots/theme-light-home.png` });
  // toggle to dark, then check persistence across reload and pages
  await page.click('#btn-theme');
  await sleep(300);
  out.afterToggle = await page.evaluate(() => ({ theme: document.documentElement.getAttribute('data-theme'), stored: JSON.parse(localStorage.getItem('clearway_uk') || 'null')?.settings, bg: getComputedStyle(document.body).backgroundColor }));
  await page.reload({ waitUntil: 'networkidle2' }); await sleep(500);
  out.afterReload = await page.evaluate(() => ({ theme: document.documentElement.getAttribute('data-theme'), stored: JSON.parse(localStorage.getItem('clearway_uk') || 'null')?.settings }));
  await page.screenshot({ path: `${EVIDENCE}/shots/theme-dark-home.png` });
  // navigate to other pages, confirm persisted dark
  const others = {};
  for (const p of ['pages/categories.html', 'pages/quiz.html?category=alertness&count=5', 'pages/dashboard.html', 'pages/hazard.html', 'pages/highway-code.html']) {
    await goto(page, BASE + p); await sleep(400);
    others[p] = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  }
  out.persistedAcross = others;
  // toggle back to light and verify
  await page.click('#btn-theme'); await sleep(300);
  out.toggledBack = await page.evaluate(() => ({ theme: document.documentElement.getAttribute('data-theme'), stored: JSON.parse(localStorage.getItem('clearway_uk') || 'null')?.settings }));
  await ctx.close();
}

log('09-theme.json', out);
console.log(JSON.stringify(out, null, 2));
await browser.close();
