const { launch, navigate, evaluate, sleep } = require('./cdp');
(async () => {
  const cdp = await launch();
  await navigate(cdp, 'https://dk3yyyy.github.io/uk-theory-test/');
  const info = await evaluate(cdp, `(() => ({
    title: document.title,
    lang: document.documentElement.lang,
    h1: [...document.querySelectorAll('h1')].map(e=>e.textContent.trim()),
    h2: [...document.querySelectorAll('h2')].map(e=>e.textContent.trim().slice(0,60)),
    navs: [...document.querySelectorAll('nav')].map(n=>({cls:n.className,label:n.getAttribute('aria-label'),links:[...n.querySelectorAll('a')].map(a=>a.textContent.trim()+' -> '+a.getAttribute('href'))})),
    landmarks: {header:!!document.querySelector('header'), main:!!document.querySelector('main'), footer:!!document.querySelector('footer')},
    buttons: [...document.querySelectorAll('button')].map(b=>({t:b.textContent.trim().slice(0,50), type:b.getAttribute('type'), aria:b.getAttribute('aria-label'), cls:b.className})),
    links: [...document.querySelectorAll('a')].slice(0,40).map(a=>({t:a.textContent.trim().slice(0,50), href:a.getAttribute('href'), cls:a.className})),
    css: [...document.styleSheets].map(s=>s.href).filter(Boolean),
    theme: localStorage.getItem('clearway_uk'),
    bodyBg: getComputedStyle(document.body).backgroundColor,
    htmlClass: document.documentElement.className
  }))()`);
  console.log(JSON.stringify(info, null, 2));
  process.exit(0);
})();
