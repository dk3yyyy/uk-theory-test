import puppeteer from '/home/ubuntu/.local/lib/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import fs from 'node:fs';
import path from 'node:path';

const EVIDENCE = '/home/ubuntu/uk-theory-test/work/qa-ops';
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
const ORIGIN = new URL(BASE).origin;
const CHROME = '/home/ubuntu/.cache/ms-playwright/chromium_headless_shell-1234/chrome-linux/headless_shell';
const log = (name, obj) => fs.writeFileSync(path.join(EVIDENCE, name), JSON.stringify(obj, null, 2));

const pages = [
  ['index', BASE],
  ['quiz', BASE + 'pages/quiz.html'],
  ['highway-code', BASE + 'pages/highway-code.html'],
  ['hazard', BASE + 'pages/hazard.html'],
  ['dashboard', BASE + 'pages/dashboard.html'],
  ['results', BASE + 'pages/results.html'],
  ['categories', BASE + 'pages/categories.html']
];

const summary = [];
for (const [name, url] of pages) {
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  await page.setBypassServiceWorker(true);
  await page.evaluateOnNewDocument(() => {
    window.__lcp = null;
    try {
      new PerformanceObserver(list => {
        const e = list.getEntries();
        if (e.length) window.__lcp = Math.round(e[e.length - 1].startTime);
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {}
  });
  const client = await page.createCDPSession();
  await client.send('Network.enable');
  await client.send('Network.setCacheDisabled', { cacheDisabled: true });
  const reqs = [];
  const byId = new Map();
  client.on('Network.requestWillBeSent', e => {
    const rec = { url: e.request.url, type: e.type, order: reqs.length, bytes: 0, status: 0, cc: null };
    reqs.push(rec); byId.set(e.requestId, rec);
  });
  client.on('Network.responseReceived', e => {
    const rec = byId.get(e.requestId); if (!rec) return;
    rec.status = e.response.status;
    rec.ct = e.response.headers['content-type'] || {};
    rec.cc = e.response.headers['cache-control'] || null;
    rec.enc = e.response.headers['content-encoding'] || null;
    rec.protocol = e.response.protocol;
  });
  client.on('Network.loadingFinished', e => { const rec = byId.get(e.requestId); if (rec) rec.bytes = e.encodedDataLength; });
  const errors = [], failed = [];
  page.on('console', m => { if (m.type() === 'error') errors.push({ type: 'console', text: m.text().slice(0, 300) }); });
  page.on('pageerror', e => errors.push({ type: 'pageerror', text: String(e).slice(0, 300) }));
  page.on('requestfailed', r => failed.push({ url: r.url(), err: r.failure()?.errorText }));

  const t0 = Date.now();
  const resp = await page.goto(url, { waitUntil: 'networkidle2', timeout: 90000 });
  await new Promise(r => setTimeout(r, 1200));
  const wallMs = Date.now() - t0;
  const data = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] || {};
    return {
      title: document.title,
      nav: { ttfb: Math.round(nav.responseStart || 0), dcl: Math.round(nav.domContentLoadedEventEnd || 0), load: Math.round(nav.loadEventEnd || 0) },
      lcp: window.__lcp,
      paints: performance.getEntriesByType('paint').map(p => ({ name: p.name, start: Math.round(p.startTime) })),
      meta: {
        description: document.querySelector('meta[name=description]')?.content || null,
        canonical: document.querySelector('link[rel=canonical]')?.href || null,
        ogTitle: document.querySelector('meta[property="og:title"]')?.content || null,
        viewport: document.querySelector('meta[name=viewport]')?.content || null,
        lang: document.documentElement.lang || null,
        theme: document.querySelector('meta[name=theme-color]')?.content || null
      },
      h1: [...document.querySelectorAll('h1')].map(e => e.textContent.trim().slice(0, 100)),
      textLen: (document.body.innerText || '').trim().length
    };
  });
  const byOrigin = {};
  for (const r of reqs) {
    let o; try { o = new URL(r.url).origin; } catch { continue; }
    if (o !== ORIGIN) byOrigin[o] = (byOrigin[o] || 0) + 1;
  }
  const totalBytes = reqs.reduce((s, r) => s + (r.bytes || 0), 0);
  const biggest = [...reqs].sort((a, b) => (b.bytes || 0) - (a.bytes || 0)).slice(0, 6).map(r => ({ url: r.url, type: r.type, bytes: r.bytes, status: r.status, cc: r.cc }));
  const out = { name, url, status: resp?.status(), wallMs, ...data, requestCount: reqs.length, totalBytes, thirdParty: byOrigin, requests: reqs, biggest, errors, failed };
  log(`page-${name}.json`, out);
  summary.push({ name, status: resp?.status(), requests: reqs.length, totalBytes, dcl: data.nav.dcl, load: data.nav.load, ttfb: data.nav.ttfb, lcp: data.lcp, thirdParty: byOrigin, biggest: biggest[0], errors: errors.length, failed: failed.length, canonical: data.meta.canonical, ogTitle: data.meta.ogTitle, description: !!data.meta.description });
  console.log(name, resp?.status(), 'reqs', reqs.length, 'bytes', Math.round(totalBytes / 1024) + 'KB', 'dcl', data.nav.dcl, 'load', data.nav.load, 'lcp', data.lcp, 'third', JSON.stringify(byOrigin), 'big', biggest[0] && Math.round(biggest[0].bytes / 1024) + 'KB', biggest[0]?.url.split('/').pop());
  await browser.close();
}
log('summary.json', summary);
