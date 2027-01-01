import puppeteer from '/home/ubuntu/.local/lib/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import fs from 'node:fs';
const CHROME = '/home/ubuntu/.cache/ms-playwright/chromium_headless_shell-1234/chrome-linux/headless_shell';
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
const pages = ['', 'pages/quiz.html', 'pages/highway-code.html', 'pages/hazard.html', 'pages/dashboard.html', 'pages/results.html', 'pages/categories.html'];
const out = [];
for (const u of pages) {
  const p = await browser.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  await p.setJavaScriptEnabled(false);
  await p.goto(BASE + u, { waitUntil: 'networkidle2' });
  const r = await p.evaluate(() => ({
    title: document.title,
    text: (document.body.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 600),
    textLen: (document.body.innerText || '').trim().length,
    noscript: [...document.querySelectorAll('noscript')].map(n => n.textContent.trim().slice(0, 200)),
    links: [...document.querySelectorAll('a')].length,
    hasForm: !!document.querySelector('form'),
    hiddenByDefault: [...document.querySelectorAll('[hidden],.hidden')].length,
    emptyContainers: ['hc-list', 'quiz-area', 'cat-list', 'bookmarks-list', 'sessions-list', 'progress-summary'].filter(id => { const e = document.getElementById(id); return e && !e.textContent.trim(); })
  }));
  out.push({ page: u || 'index', ...r });
  console.log('==', u || 'index', 'textLen', r.textLen, 'noscript', r.noscript.length, 'empty', r.emptyContainers.join(','));
  console.log(r.text.slice(0, 400));
  await p.close();
}
fs.writeFileSync('/home/ubuntu/uk-theory-test/work/qa-ops/nojs.json', JSON.stringify(out, null, 2));
await browser.close();
