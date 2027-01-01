import { launch, BASE, sleep } from './cdp.mjs';
import fs from 'node:fs';

const { newPage, proc } = await launch({ port: 9333 });
const p = await newPage();
await p.media('light');
await p.viewport(390, 844, true);
await p.goto(BASE, 1500);
console.log(await p.eval(`(() => {
  const de = document.documentElement;
  const nav = document.querySelector('.lp-nav');
  const links = [...document.querySelectorAll('.lp-links a')].map(a => ({t:a.textContent, r:a.getBoundingClientRect().toJSON(), vis:a.checkVisibility()}));
  const vis = [...document.querySelectorAll('a,button')].filter(e=>e.checkVisibility()).map(e=>({tag:e.tagName,txt:e.textContent.trim().slice(0,30),href:e.getAttribute('href'),r:e.getBoundingClientRect().toJSON()}));
  return {title:document.title, iw:innerWidth, sw:de.scrollWidth, bodySW:document.body.scrollWidth, nav:nav?.getBoundingClientRect().toJSON(), links, vis};
})()`));
await p.screenshot('smoke-home-390');
await p.send('Browser.close');
proc.kill();
