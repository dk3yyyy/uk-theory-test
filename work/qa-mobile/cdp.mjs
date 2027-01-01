// Minimal raw-CDP driver (node 26 WebSocket + headless_shell)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1234/chrome-linux/headless_shell';
export const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';

export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function launch({ port = 9333, profile = '/home/ubuntu/uk-theory-test/work/qa-mobile/profile', windowSize = '1280,900', keepProfile = false, extraArgs = [] } = {}) {
  if (!keepProfile) fs.rmSync(profile, { recursive: true, force: true });
  fs.mkdirSync(profile, { recursive: true });
  const proc = spawn(CHROME, [
    '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--disable-extensions', '--disable-background-networking', '--disable-sync',
    '--remote-debugging-port=' + port, '--user-data-dir=' + profile,
    '--window-size=' + windowSize, ...extraArgs, 'about:blank'
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  proc.stderr.on('data', () => {});
  let version;
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      version = await r.json();
      break;
    } catch { await sleep(200); }
  }
  if (!version) throw new Error('chrome did not start');
  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const pending = new Map();
  const listeners = [];
  let id = 0;
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message + ' ' + JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method) {
      for (const l of listeners) l(msg);
    }
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const mid = ++id;
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
  });

  async function newPage() {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Page.enable', {}, sessionId);
    await send('Runtime.enable', {}, sessionId);
    await send('Network.enable', {}, sessionId);
    const page = {
      targetId, sessionId,
      send: (m, p) => send(m, p, sessionId),
      async eval(expr, awaitPromise = true) {
        const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise, userGesture: true }, sessionId);
        if (r.exceptionDetails) throw new Error('eval failed: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
        return r.result.value;
      },
      async viewport(width, height, mobile) {
        await send('Emulation.setDeviceMetricsOverride', {
          width, height, deviceScaleFactor: 1, mobile: !!mobile,
          screenWidth: width, screenHeight: height
        }, sessionId);
        await send('Emulation.setTouchEmulationEnabled', { enabled: !!mobile, maxTouchPoints: mobile ? 5 : 1 }, sessionId);
      },
      async media(scheme) {
        await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] }, sessionId);
      },
      async goto(url, waitMs = 900) {
        await send('Page.navigate', { url }, sessionId);
        for (let i = 0; i < 80; i++) {
          await sleep(100);
          try {
            const ok = await send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true }, sessionId);
            if (ok.result.value === 'complete') break;
          } catch {}
        }
        await sleep(waitMs);
      },
      async screenshot(name) {
        const r = await send('Page.captureScreenshot', { format: 'png' }, sessionId);
        const f = path.join('/home/ubuntu/uk-theory-test/work/qa-mobile/shots', name + '.png');
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, Buffer.from(r.data, 'base64'));
        return f;
      },
      async offline(on) {
        await send('Network.emulateNetworkConditions', {
          offline: on, latency: 0, downloadThroughput: on ? 0 : -1, uploadThroughput: on ? 0 : -1
        }, sessionId);
      },
      async scrollTo(y) {
        await send('Runtime.evaluate', { expression: `window.scrollTo(0, ${y})`, returnByValue: true }, sessionId);
        await sleep(400);
      }
    };
    return page;
  }
  return { proc, send, newPage, version, ws };
}
