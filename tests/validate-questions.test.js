// Data smoke tests for the DVSA question bank: a malformed entry can render
// a question with no correct answer and silently break mock tests.
// Run with: node --test tests/validate-questions.test.js
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const questions = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'data', 'questions.json'), 'utf8')
);

test('bank has the advertised 335 questions', () => {
  assert.strictEqual(questions.length, 335);
});

test('every question has a hint, and every image path exists', () => {
  for (const q of questions) {
    assert.ok(typeof q.hint === 'string' && q.hint.trim().length >= 20, `${q.id}: missing hint`);
    if (q.image) {
      const p = path.join(__dirname, '..', q.image);
      assert.ok(fs.existsSync(p), `${q.id}: missing image ${q.image}`);
      assert.ok(typeof q.imageAlt === 'string' && q.imageAlt.trim().length >= 20,
        `${q.id}: image needs a descriptive imageAlt`);
    }
  }
  const withImage = questions.filter(q => q.image);
  assert.strictEqual(withImage.length, 43, 'expected 43 picture questions');
  assert.ok(new Set(withImage.map(q => q.image)).size >= 39, 'expected at least 39 distinct sign images');
});

test('every question is well-formed', () => {
  const seenIds = new Set();
  for (const q of questions) {
    const where = `question ${q.id || '(no id)'}`;
    assert.ok(q.id && !seenIds.has(q.id), `${where}: missing or duplicate id`);
    seenIds.add(q.id);
    assert.ok(q.category, `${where}: missing category`);
    assert.ok(typeof q.question === 'string' && q.question.trim(), `${where}: empty text`);
    assert.ok(Array.isArray(q.options) && q.options.length === 4, `${where}: needs exactly 4 options`);
    assert.ok(q.explanation, `${where}: missing explanation`);
    // correct answer must reference one of the options (e.g. "B")
    const letters = q.options.map(o => String(o).trim().charAt(0));
    assert.ok(letters.includes(String(q.correct).trim()), `${where}: correct "${q.correct}" not among options`);
  }
});

test('all 15 DVSA categories are covered', () => {
  const categories = new Set(questions.map(q => q.category));
  assert.strictEqual(categories.size, 15, `found ${categories.size} categories: ${[...categories].join(', ')}`);
});
