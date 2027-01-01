import puppeteer from '/home/ubuntu/.local/lib/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import fs from 'node:fs';
import path from 'node:path';
const EVIDENCE = '/home/ubuntu/uk-theory-test/work/qa-ops';
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
const CHROME = '/home/ubuntu/.cache/ms-playwright/chromium_headless_shell-1234/chrome-linux/headless_shell';
const log = (n, o) => fs.writeFileSync(path.join(EVIDENCE, n), JSON.stringify(o, null, 2));

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });

async function mk(js = true) {
  const p = await browser.newPage();
  await p.setViewport({ width: 1280, height: 900 });
  await p.setJavaScriptEnabled(js);
  await p.setBypassServiceWorker(true);
  return p;
}

const payloads = {
  script: '<script>window.__xss=1</script>',
  img: '"><img src=x onerror="window.__xss=1">',
  svg: "'><svg onload=window.__xss=1>",
  html: '<h1 id=pwn>pwned</h1>',
  long: 'A'.repeat(5000) + '<img src=x onerror=window.__xss=1>'
};

const xss = [];
async function probe(label, url, fn) {
  const page = await mk();
  const dialogs = [], errors = [];
  page.on('dialog', async d => { dialogs.push(d.message()); await d.dismiss(); });
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  let status = null;
  try { status = (await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 }))?.status(); } catch (e) { errors.push('nav: ' + e.message); }
  if (fn) await fn(page);
  await new Promise(r => setTimeout(r, 600));
  const state = await page.evaluate(() => ({
    xss: window.__xss || 0,
    pwn: !!document.getElementById('pwn'),
    badImgs: document.querySelectorAll('img[src="x"]').length,
    svgs: document.querySelectorAll('svg[onload]').length,
    textLen: (document.body.innerText || '').length,
    bodyHasPayload: document.body.innerHTML.includes('<script>window.__xss') || document.body.innerHTML.includes('onerror='),
    title: document.title,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
  }));
  xss.push({ label, url: url.slice(0, 200), status, dialogs, errors, ...state });
  console.log(label, 'xss=' + state.xss, 'pwn=' + state.pwn, 'badImgs=' + state.badImgs, 'textLen=' + state.textLen, 'dialogs=' + dialogs.length, 'errors=' + errors.length);
  await page.close();
}

for (const [k, v] of Object.entries(payloads)) {
  const e = encodeURIComponent(v);
  await probe('quiz-category-' + k, BASE + 'pages/quiz.html?mode=category&category=' + e + '&count=5');
  await probe('quiz-mode-' + k, BASE + 'pages/quiz.html?mode=' + e);
  await probe('quiz-count-' + k, BASE + 'pages/quiz.html?mode=category&category=alertness&count=' + e);
  await probe('hc-hash-' + k, BASE + 'pages/highway-code.html#rule-' + e, async p => p.keyboard.press('Tab'));
}
await probe('hc-search-img', BASE + 'pages/highway-code.html', async p => {
  await p.click('#hc-q').catch(() => {});
  await p.type('#hc-q', '"><img src=x onerror=window.__xss=1><script>window.__xss=2</script>');
  await new Promise(r => setTimeout(r, 500));
});

// dashboard localStorage tamper -> stored XSS into innerHTML
await probe('dashboard-ls-html-key', BASE + 'pages/dashboard.html', async p => {
  await p.evaluate(() => {
    localStorage.setItem('clearway_uk', JSON.stringify({
      progress: { '<img src=x onerror="window.__xss=1">': { attempted: 5, correct: 0 } },
      bookmarks: [], settings: {}, sessions: []
    }));
    location.reload();
  });
  await new Promise(r => setTimeout(r, 1200));
});
await probe('results-session-html', BASE + 'pages/results.html', async p => {
  await p.evaluate(() => {
    sessionStorage.setItem('clearway_last_session', JSON.stringify({
      score: 1, totalQuestions: 2, timeTaken: 30, mode: '<img src=x onerror="window.__xss=1">',
      answers: [{ questionId: 'x', category: '<img src=x onerror="window.__xss=1">', chosen: 'A', correct: false, timeSpent: 1 }], passed: false
    }));
    location.reload();
  });
  await new Promise(r => setTimeout(r, 1200));
});
log('xss.json', xss);
await browser.close();
