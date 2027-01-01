import puppeteer from '/home/ubuntu/.local/lib/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import fs from 'node:fs';
const CHROME = '/home/ubuntu/.cache/ms-playwright/chromium_headless_shell-1234/chrome-linux/headless_shell';
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
const out = [];
for (const [name, path] of [['index', ''], ['quiz', 'pages/quiz.html'], ['highway-code', 'pages/highway-code.html']]) {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
  const p = await b.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  await p.setBypassServiceWorker(true);
  await p.evaluateOnNewDocument(() => {
    window.__lcp = null;
    new PerformanceObserver(l => { const e = l.getEntries(); if (e.length) window.__lcp = Math.round(e[e.length - 1].startTime); }).observe({ type: 'largest-contentful-paint', buffered: true });
    window.__cls = 0;
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  const c = await p.createCDPSession();
  await c.send('Network.enable');
  await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
  await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const t0 = Date.now();
  await p.goto(BASE + path, { waitUntil: 'networkidle2', timeout: 120000 });
  await new Promise(r => setTimeout(r, 2500));
  const r = await p.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0];
    return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), lcp: window.__lcp, cls: +window.__cls.toFixed(3) };
  });
  out.push({ name, ...r, wallMs: Date.now() - t0 });
  console.log(name, JSON.stringify(r), 'wall', Date.now() - t0);
  await b.close();
}
fs.writeFileSync('/home/ubuntu/uk-theory-test/work/qa-ops/throttled.json', JSON.stringify(out, null, 2));
