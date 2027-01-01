// Minimal raw-CDP harness using Node's global WebSocket + headless chrome
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const SHELL = '/home/ubuntu/.cache/ms-playwright/chromium_headless_shell-1234/chrome-linux/headless_shell';
const PORT = 9333 + Math.floor(Math.random() * 400);
const OUT = '/home/ubuntu/uk-theory-test/work/qa-a11y2';

function getJSON(url) {
  return new Promise((res, rej) => {
    http.get(url, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } }); }).on('error', rej);
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map(); this.events = []; this.ws.addEventListener('message', ev => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) { const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
      else if (m.method) this.events.push(m);
    }); }
  send(method, params = {}) { const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params })); return new Promise((res, rej) => {
      this.pending.set(id, { res, rej }); setTimeout(() => { if (this.pending.has(id)) { this.pending.delete(id); rej(new Error('timeout ' + method)); } }, 30000); }); }
}

async function launch(extraArgs = []) {
  const dir = fs.mkdtempSync('/home/ubuntu/.hermes/cache/scratch/prof-');
  const proc = spawn(SHELL, ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, '--window-size=1280,900', '--force-device-scale-factor=1', ...extraArgs, 'about:blank'], { stdio: 'ignore' });
  let list;
  for (let i = 0; i < 60; i++) { try { list = await getJSON(`http://127.0.0.1:${PORT}/json/list`); if (list && list.length) break; } catch {} await sleep(250); }
  if (!list) throw new Error('no devtools');
  const page = list.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
  const cdp = new CDP(ws);
  await cdp.send('Page.enable'); await cdp.send('Runtime.enable'); await cdp.send('Network.enable');
  cdp.proc = proc;
  return cdp;
}

async function navigate(cdp, url, waitMs = 1400) {
  await cdp.send('Page.navigate', { url });
  await sleep(waitMs);
  // wait for load via readyState
  for (let i = 0; i < 40; i++) { const r = await evaluate(cdp, 'document.readyState'); if (r === 'complete') break; await sleep(200); }
  await sleep(500);
}
async function evaluate(cdp, expr) {
  const r = await cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500));
  return r.result.value;
}
async function screenshot(cdp, name) {
  const r = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const p = path.join(OUT, name);
  fs.writeFileSync(p, Buffer.from(r.data, 'base64'));
  return p;
}
function close(cdp) { try { cdp.ws.close(); } catch {} try { cdp.proc.kill('SIGKILL'); } catch {} }

module.exports = { launch, navigate, evaluate, screenshot, close, sleep, CDP, getJSON, OUT, PORT };
