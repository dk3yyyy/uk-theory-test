import { launch, BASE, sleep } from './cdp.mjs';
import fs from 'node:fs';
const OUT = '/home/ubuntu/uk-theory-test/work/qa-mobile';
const b = await launch({ port: 9351, profile: OUT + '/profile-deeplink-first' });
const p = await b.newPage();
await p.media('light'); await p.viewport(390, 844, true);
await p.goto(BASE + 'pages/highway-code.html', 2500);
const r = await p.eval(`(async () => {
  const regs = navigator.serviceWorker ? await navigator.serviceWorker.getRegistrations() : [];
  const keys = await caches.keys();
  return { url: location.href, regs: regs.length, caches: keys, controller: !!navigator.serviceWorker.controller };
})()`);
console.log(r);
fs.writeFileSync(OUT + '/deeplink-first-sw.json', JSON.stringify(r, null, 2));
await p.send('Browser.close'); b.proc.kill();
