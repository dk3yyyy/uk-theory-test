#!/usr/bin/env node
// Clearway UK - Test Runner
// Usage: node run-tests.js

'use strict';

console.log('');
console.log('╔═══════════════════════════════════════════╗');
console.log('║       Clearway UK - Test Suite            ║');
console.log('╚═══════════════════════════════════════════╝');

let totalPassed = 0;
let totalFailed = 0;
const suiteResults = [];

// ── Run test-questions.js ─────────────────────────────────────
try {
  const r = require('./tests/test-questions.js');
  totalPassed += r.passed;
  totalFailed += r.failed;
  suiteResults.push({ name: 'test-questions.js', passed: r.passed, failed: r.failed, failures: r.failures });
} catch (err) {
  console.error('\n💥 test-questions.js threw an uncaught error:', err.message);
  totalFailed++;
  suiteResults.push({ name: 'test-questions.js', passed: 0, failed: 1, failures: [{ label: 'Module load error', detail: err.message }] });
}

// ── Run test-scoring.js ──────────────────────────────────────
try {
  const r = require('./tests/test-scoring.js');
  totalPassed += r.passed;
  totalFailed += r.failed;
  suiteResults.push({ name: 'test-scoring.js', passed: r.passed, failed: r.failed, failures: r.failures });
} catch (err) {
  console.error('\n💥 test-scoring.js threw an uncaught error:', err.message);
  totalFailed++;
  suiteResults.push({ name: 'test-scoring.js', passed: 0, failed: 1, failures: [{ label: 'Module load error', detail: err.message }] });
}

// ── Service worker sanity ────────────────────────────────────
try {
  const fs = require('fs');
  const vm = require('vm');
  const sw = fs.readFileSync('./sw.js', 'utf8');
  new vm.Script(sw, { filename: 'sw.js' });              // must parse
  const m = sw.match(/const CACHE_NAME = 'clearway-v(\d+)'/);
  if (!m) throw new Error('missing CACHE_NAME');
  const shell = sw.slice(sw.indexOf('const APP_SHELL'), sw.indexOf('self.addEventListener'));
  const missing = [...shell.matchAll(/BASE \+ '([^']+)'/g)].map(x => x[1]).filter(rel => !fs.existsSync(rel));
  if (missing.length) throw new Error('missing from disk: ' + missing.join(', '));
  const names = [...shell.matchAll(/'([^']+\.(?:webp|svg|png|jpg))'/g)].map(x => x[1]).filter(n => n.includes('-'));
  totalPassed++;
  suiteResults.push({ name: 'sw.js sanity', passed: 1, failed: 0, failures: [] });
} catch (err) {
  totalFailed++;
  suiteResults.push({ name: 'sw.js sanity', passed: 0, failed: 1, failures: [{ label: 'Service worker', detail: err.message }] });
}

printSummary();

function printSummary() {
  console.log('\n');
  console.log('═══════════════════════════════════════════════');
  console.log('  RESULTS SUMMARY');
  console.log('═══════════════════════════════════════════════');

  suiteResults.forEach(suite => {
    const icon = suite.failed === 0 ? '✅' : '❌';
    console.log(`  ${icon}  ${suite.name.padEnd(22)} passed: ${suite.passed}  failed: ${suite.failed}`);
    if (suite.failures && suite.failures.length) {
      suite.failures.forEach(f => {
        console.log(`       ↳ FAIL: ${f.label}${f.detail ? ' - ' + f.detail : ''}`);
      });
    }
  });

  console.log('───────────────────────────────────────────────');
  console.log(`  Total:  ${totalPassed + totalFailed} tests  |  ✅ ${totalPassed} passed  |  ❌ ${totalFailed} failed`);
  console.log('═══════════════════════════════════════════════');

  if (totalFailed === 0) {
    console.log('\n  🎉  All tests passed!\n');
  } else {
    console.log(`\n  ⚠️   ${totalFailed} test(s) failed. Review failures above.\n`);
    process.exit(1);
  }
}
