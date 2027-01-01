const { launch, navigate, evaluate, sleep } = require('./cdp');
const BASE = 'https://dk3yyyy.github.io/uk-theory-test/';
(async () => {
  const cdp = await launch();
  await navigate(cdp, BASE + 'pages/quiz.html?mode=practice', 2000);
  await evaluate(cdp, `document.querySelectorAll('.option-btn')[0].click()`);
  await sleep(600);
  await evaluate(cdp, `document.getElementById('btn-next').focus()`);
  console.log('before next:', await evaluate(cdp, `document.activeElement.id`));
  await evaluate(cdp, `document.getElementById('btn-next').click()`);
  await sleep(800);
  console.log('after next:', await evaluate(cdp, `({tag:document.activeElement.tagName, id:document.activeElement.id, count:document.querySelector('.quiz-count')?.textContent})`));
  // check whether question text is in live region / heading
  console.log('question attrs:', await evaluate(cdp, `(() => { const q=document.querySelector('.question-text'); return {tag:q.tagName, role:q.getAttribute('role'), live:q.closest('[aria-live]')?.id||null, text:q.textContent.slice(0,50)}; })()`));
  process.exit(0);
})();
