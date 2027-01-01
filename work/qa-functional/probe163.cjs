const fs = require('fs'); const vm = require('vm');
try {
  const src = fs.readFileSync('/home/ubuntu/uk-theory-test/data/highway-code.js', 'utf8');
  const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(src, ctx);
  const rules = ctx.window.HIGHWAY_CODE.sections.flatMap(s => s.rules);
  const r = rules.find(x => x.rule === '163');
  console.log(r.paragraphs.filter(p => p.includes('211')));
} catch (e) { console.log('ERR', e.message.slice(0, 200)); }
