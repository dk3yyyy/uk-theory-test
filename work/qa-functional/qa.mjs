// QA harness for the live UK theory test site
import puppeteer from '/home/ubuntu/.local/lib/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import fs from 'node:fs';
import path from 'node:path';

export const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
export const EVIDENCE = '/home/ubuntu/uk-theory-test/work/qa-functional';
const CHROME = '/home/ubuntu/.cache/ms-playwright/chromium_headless_shell-1234/chrome-linux/headless_shell';

export function log(name, obj) {
  const p = path.join(EVIDENCE, name);
  fs.writeFileSync(p, JSON.stringify(obj, null, 2));
  return p;
}

export async function launch(opts = {}) {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'],
    defaultViewport: opts.viewport || { width: 1280, height: 900 },
  });
  return browser;
}

export function attach(page, rec) {
  page.on('console', m => {
    if (m.type() === 'error' || m.type() === 'warning') rec.console.push({ type: m.type(), text: m.text(), url: page.url() });
  });
  page.on('pageerror', e => rec.pageerrors.push({ text: String(e), url: page.url() }));
  page.on('requestfailed', r => rec.failed.push({ url: r.url(), err: r.failure()?.errorText, type: r.resourceType() }));
  page.on('response', r => { if (r.status() >= 400) rec.httpErrors.push({ url: r.url(), status: r.status(), type: r.request().resourceType() }); });
}

export function newRec() { return { console: [], pageerrors: [], failed: [], httpErrors: [] }; }

// Clear storage exactly once per browser profile, not on every navigation.
export async function initOnce(page, storage) {
  await page.evaluateOnNewDocument((st) => {
    if (!localStorage.getItem('__qa_init')) {
      localStorage.clear(); sessionStorage.clear();
      localStorage.setItem('__qa_init', '1');
      if (st) localStorage.setItem('clearway_uk', JSON.stringify(st));
    }
  }, storage || null);
}

export async function goto(page, url) {
  const resp = await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
  return resp ? resp.status() : null;
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function injectMetrics(page) {
  return page.evaluate(() => {
    // horizontal scroll & edge overflow detection
    const vw = document.documentElement.clientWidth;
    const overflow = document.documentElement.scrollWidth - vw;
    const bad = [];
    const els = document.querySelectorAll('body *');
    const skip = new Set(['SCRIPT','STYLE','NOSCRIPT','LINK','META']);
    for (const el of els) {
      if (skip.has(el.tagName)) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right > vw + 2) {
        bad.push({ tag: el.tagName, cls: el.className && String(el.className).slice(0,80), right: Math.round(r.right), vw, text: (el.innerText||'').trim().slice(0,60) });
      }
    }
    return { vw, scrollWidth: document.documentElement.scrollWidth, overflow, offRight: bad.slice(0, 30), offRightCount: bad.length };
  });
}
