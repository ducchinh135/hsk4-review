// Unit tests for the mistakes notebook. Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAIR_BY_ID } from '../src/compare.js';
import { ALL_WORDS } from '../src/lessons.js';
import { MISTAKE_KINDS, mistakesOf } from '../src/mistakes.js';

const r = (keys) => Object.fromEntries(keys.map((k) => [k, { s: 'r', t: 1 }]));

test('mistakesOf() puts every needs-review mark in its tab, with a summary and a link', () => {
  const w = ALL_WORDS.find((x) => x[0] !== '法律')[0];
  const cid = Object.keys(PAIR_BY_ID).sort()[0];
  const marks = { ...r([w, 'g:1.1', 'c:' + cid, 'l:p1-001', 'r:p1-001', 'r:p2-001', 'r:p3-001.1', 'y:3:58']), 法律: { s: 'k' } };
  const m = mistakesOf(marks);
  assert.deepEqual(MISTAKE_KINDS.map((k) => k.id), ['vocab', 'grammar', 'compare', 'listening', 'reading', 'exam']);
  assert.equal(m.vocab.length, 1);
  assert.equal(m.vocab[0].title, w);
  assert.equal(m.vocab[0].link, '/word/' + encodeURIComponent(w), 'a word opens its own page');
  assert.equal(m.grammar[0].link, '/grammar#1.1');
  assert.equal(m.compare[0].link, '/compare#' + cid);
  assert.equal(m.listening[0].link, '/listening/p1/review');
  assert.deepEqual(m.reading.map((x) => x.link), ['/reading/p1/review', '/reading/p2/review', '/reading/p3/review']);
  assert.equal(m.exam[0].link, '/exam3/3/reading#q58', 'the question in its section of the test');
  for (const list of Object.values(m)) for (const x of list) assert.ok(x.key && x.title && x.link, JSON.stringify(x));
});

test('mistakesOf() skips unknown keys and items not marked needs-review', () => {
  const m = mistakesOf({ ...r(['g:99.9', 'c:999', 'l:zz', 'r:p9-1', 'y:99:1', 'không phải từ']), 'g:1.1': { s: 'k' } });
  assert.equal(Object.values(m).flat().length, 0);
  assert.equal(mistakesOf(r(['x:3:58'])).exam.length, 0, 'HSK 2.0 marks are no longer listed');
});

test('mistakesOf(): reading passage questions start with the passage, so they tell apart', () => {
  const m = mistakesOf(r(['r:p3-001.1', 'r:p3-002.1']), []);
  assert.notEqual(m.reading[0].title, m.reading[1].title);
});
