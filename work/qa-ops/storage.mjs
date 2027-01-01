import puppeteer from '/home/ubuntu/.local/lib/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import fs from 'node:fs';
import path from 'node:path';
const EVIDENCE = '/home/ubuntu/uk-theory-test/work/qa-ops';
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
const CHROME = '/home/ubuntu/.cache/ms-playwright/chromium_headless_shell-1234/chrome-linux/headless_shell';
const log = (n, o) => fs.writeFileSync(path.join(EVIDENCE, n), JSON.stringify(o, null, 2));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });

const cases = {
  'garbage': 'not json at all {{{',
  'empty-object': '{}',
  'nulls': '{"progress":null,"bookmarks":null,"settings":null,"sessions":null}',
  'bad-types': '{"progress":"oops","bookmarks":"oops","settings":"oops","sessions":"oops"}',
  'session-null': '{"progress":{},"bookmarks":[],"settings":{},"sessions":[null]}',
  'session-bad-fields': '{"progress":{},"bookmarks":[],"settings":{},"sessions":[{"date":"not-a-date","score":"x","totalQuestions":"y"}]}',
  'huge-progress': '{"progress":{"alertness":{"attempted":999999999999999999999,"correct":-5}},"bookmarks":[],"settings":{},"sessions":[]}'
};
const targets = ['index.html', 'pages/quiz.html', 'pages/highway-code.html', 'pages/dashboard.html', 'pages/results.html'];
const results = [];
for (const [cname, value] of Object.entries(cases)) {
  for (const t of targets) {
    const p = await browser.newPage();
    await p.setJavaScriptEnabled(true);
    await p.setBypassServiceWorker(true);
    const errors = [];
    p.on('pageerror', e => errors.push(String(e).slice(0, 250)));
    p.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 250)); });
    await p.goto(BASE + t, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.evaluate(v => { localStorage.setItem('clearway_uk', v); }, value);
    await p.reload({ waitUntil: 'networkidle2', timeout: 60000 });
    await new Promise(r => setTimeout(r, 500));
    const st = await p.evaluate(() => ({
      title: document.title, textLen: (document.body.innerText || '').trim().length,
      bodyStart: (document.body.innerText || '').trim().slice(0, 120).replace(/\s+/g, ' '),
      stillThere: localStorage.getItem('clearway_uk')?.slice(0, 80),
      keys: Object.keys(localStorage), ssh: Object.keys(sessionStorage),
      hasNaN: /NaN|undefined/.test(document.body.innerText || ''), dark: document.documentElement.getAttribute('data-theme'),
      qcount: document.getElementById('q-count')?.textContent || null
    }));
    results.push({ case: cname, page: t, errors, ...st });
    console.log(cname, t, 'errs', errors.length, 'text', st.textLen, 'NaN', st.hasNaN, 'dark', st.dark, st.errorsPreview || '');
    await p.close();
  }
}
log('storage-corruption.json', results);

// normal-use keys: one-question quiz, syntax of stored state
const p = await browser.newPage();
await p.setBypassServiceWorker(true);
await p.goto(BASE + 'pages/quiz.html?mode=category&category=alertness&count=1', { waitUntil: 'networkidle2' });
await p.evaluate(() => localStorage.clear());
await p.reload({ waitUntil: 'networkidle2' });
await p.click('.option-btn');
await p.click('#btn-next');
await new Promise(r => setTimeout(r, 1500));
const flow = await p.evaluate(() => ({
  url: location.href, keys: Object.keys(localStorage), ssh: Object.keys(sessionStorage),
  state: localStorage.getItem('clearway_uk'), last: sessionStorage.getItem('clearway_last_session')?.slice(0, 400)
}));
log('storage-normal.json', flow);
console.log('normal keys', flow.keys, 'ssh', flow.ssh, 'url', flow.url);
await browser.close();
