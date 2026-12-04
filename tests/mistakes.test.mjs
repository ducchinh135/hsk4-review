// Unit tests for the mistakes notebook and the exam list. Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAIR_BY_ID } from '../src/compare.js';
import { TESTS, sectionQuestions, testByNo } from '../src/exam.js';
import { ALL_WORDS } from '../src/lessons.js';
import { EXAM_FILTERS, MISTAKE_KINDS, examCovers, filterTests, mistakesOf } from '../src/mistakes.js';

const r = (keys) => Object.fromEntries(keys.map((k) => [k, { s: 'r', t: 1 }]));

test('mistakesOf() puts every needs-review mark in its tab, with a summary and a link', () => {
  const w = ALL_WORDS.find((x) => x[0] !== '法律')[0];
  const cid = Object.keys(PAIR_BY_ID).sort()[0];
  const marks = { ...r([w, 'g:1.1', 'c:' + cid, 'l:p1-001', 'r:p1-001', 'r:p2-001', 'r:p3-001.1', 'x:3:58']), 法律: { s: 'k' } };
  const attempts = [
    { id: 'a1', test: 3, mode: 'study', at: 100, answers: { 58: 1 } },
    { id: 'a2', test: 3, mode: 'real', at: 200, answers: { 58: 2 } },
    { id: 'a3', test: 3, mode: 'real', at: 300, answers: { 1: true } },
  ];
  const m = mistakesOf(marks, attempts);
  assert.deepEqual(MISTAKE_KINDS.map((k) => k.id), ['vocab', 'grammar', 'compare', 'listening', 'reading', 'exam']);
  assert.equal(m.vocab.length, 1);
  assert.equal(m.vocab[0].title, w);
  assert.equal(m.vocab[0].link, '/word/' + encodeURIComponent(w), 'a word opens its own page');
  assert.equal(m.grammar[0].link, '/grammar#1.1');
  assert.equal(m.compare[0].link, '/compare#' + cid);
  assert.equal(m.listening[0].link, '/listening/p1/review');
  assert.deepEqual(m.reading.map((x) => x.link), ['/reading/p1/review', '/reading/p2/review', '/reading/p3/review']);
  assert.equal(m.exam[0].link, '/exam/review/a2#q58', 'the latest attempt that answered the question');
  for (const list of Object.values(m)) for (const x of list) assert.ok(x.key && x.title && x.link, JSON.stringify(x));
});

test('mistakesOf() skips unknown keys and items not marked needs-review', () => {
  const m = mistakesOf({ ...r(['g:99.9', 'c:999', 'l:zz', 'r:p9-1', 'x:999:1', 'không phải từ']), 'g:1.1': { s: 'k' } }, []);
  assert.equal(Object.values(m).flat().length, 0);
  const noAttempt = mistakesOf(r(['x:3:58']), []);
  assert.equal(noAttempt.exam[0].link, '/exam/3/study', 'no attempt answered it: open the test');
  const blank = mistakesOf(r(['x:3:58']), [{ id: 'z', test: 3, mode: 'real', at: 5, answers: {} }]);
  assert.equal(blank.exam[0].link, '/exam/review/z#q58', 'left blank in a real exam: that attempt');
});

test('examCovers(): attempts and best real-exam score of each test', () => {
  const sc = (l, rd, w) => ({ listening: { score: l, total: 45 }, reading: { score: rd, total: 40 }, writing: { score: w, total: 10 } });
  const covers = examCovers([
    { test: 3, mode: 'real', scores: sc(45, 40, 10), selfMarks: {} },
    { test: 3, mode: 'study', scores: sc(1, 1, 1) },
    { test: 4, mode: 'study', scores: sc(1, 1, 1) },
  ]);
  assert.equal(covers[3].count, 2);
  assert.equal(covers[3].best, 300 - 33);
  assert.equal(covers[4].count, 1);
  assert.equal(covers[4].best, null);
  assert.equal(covers[5], undefined);
});

test('filterTests(): all, Hanban, the book, not done yet', () => {
  assert.deepEqual(EXAM_FILTERS.map((f) => f[0]), ['all', 'hanban', 'book', 'todo']);
  const covers = { 1: { count: 1 } };
  assert.equal(filterTests(TESTS, 'all', covers).length, TESTS.length);
  assert.ok(filterTests(TESTS, 'hanban', covers).every((t) => t.source === 'hanban'));
  assert.ok(filterTests(TESTS, 'book', covers).every((t) => t.source === 'book'));
  assert.ok(!filterTests(TESTS, 'todo', covers).some((t) => t.test === 1));
});

test('mistakesOf(): an exam question links to the latest attempt where it was wrong', () => {
  const q = sectionQuestions(testByNo(3), 'reading').find((x) => x.no === 70);
  const wrong = (q.answer + 1) % q.options.length;
  const m = mistakesOf(r(['x:3:70']), [
    { id: 'wrong', test: 3, mode: 'real', at: 1, answers: { 70: wrong } },
    { id: 'right', test: 3, mode: 'real', at: 2, answers: { 70: q.answer } },
  ]);
  assert.equal(m.exam[0].link, '/exam/review/wrong#q70');
});

test('mistakesOf(): reading passage questions start with the passage, so they tell apart', () => {
  const m = mistakesOf(r(['r:p3-001.1', 'r:p3-002.1']), []);
  assert.notEqual(m.reading[0].title, m.reading[1].title);
});

test('examCovers(): a legacy best-score stub does not count as an attempt; pass is kept', () => {
  const legacy = { test: 7, mode: 'real', legacy: true, scores: { listening: { score: 30, total: 45 }, reading: { score: 30, total: 40 } } };
  const covers = examCovers([legacy, { test: 7, mode: 'real', legacy: true, bestTotal: 70, scores: null }]);
  assert.equal(covers[7].count, 1);
  assert.equal(covers[7].pass, true);
});
