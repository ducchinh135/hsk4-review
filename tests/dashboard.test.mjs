// Unit tests for the dashboard numbers and the study day. Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { studyDay } from '../src/day.js';
import { loadLastPage, markSummary, saveLastPage, sectionProgress, wordOfDay } from '../src/dashboard.js';

test('studyDay() starts the day at 4am local time', () => {
  const d = (h, m) => new Date(2026, 11, 3, h, m);
  assert.equal(studyDay(d(3, 59)), studyDay(d(4, 0)) - 1);
  assert.equal(studyDay(d(4, 0)), studyDay(d(23, 59)));
  assert.equal(studyDay(new Date(2026, 11, 4, 3, 0)), studyDay(d(23, 59)));
});

test('markSummary() counts known words and needs-review items per kind', () => {
  const all = { 法律: { s: 'k' }, 俩: { s: 'r' }, 'g:1.1': { s: 'r' }, 'g:1.2': { s: 'k' }, 'c:001': { s: 'r' },
    'l:p1-001': { s: 'r' }, 'r:p3-001.1': { s: 'r' }, 'x:3:58': { s: 'r' }, 'y:2:40': { s: 'r' }, 印象: { s: '' }, 不是词: { s: 'k' } };
  assert.deepEqual(markSummary(all), { known: 1, wordReview: 1, grammar: 1, compare: 1, listening: 1, reading: 1, exam: 1 }, 'the 2.0 x: mark no longer counts');
  assert.deepEqual(markSummary({}), { known: 0, wordReview: 0, grammar: 0, compare: 0, listening: 0, reading: 0, exam: 0 });
});

test('wordOfDay() prefers unknown words and always returns a word', () => {
  const words = [['甲'], ['乙'], ['丙']];
  const known = new Set(['甲']);
  for (let day = 0; day < 10; day++) {
    const w = wordOfDay(day, (h) => (known.has(h) ? 'k' : ''), words);
    assert.notEqual(w[0], '甲');
  }
  assert.ok(wordOfDay(5, () => 'k', words));
  assert.deepEqual(wordOfDay(7, () => '', words), wordOfDay(7, () => '', words));
});

test('last page survives a throwing storage', () => {
  const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  assert.equal(loadLastPage(bad), null);
  assert.doesNotThrow(() => saveLastPage({ path: '/grammar', title: 'Ngữ pháp' }, bad));
  const mem = new Map();
  const ok = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  saveLastPage({ path: '/grammar', title: 'Ngữ pháp' }, ok);
  assert.deepEqual(loadLastPage(ok), { path: '/grammar', title: 'Ngữ pháp' });
});

test('sectionProgress() has a line for every section and no NaN for a new learner', () => {
  const lines = sectionProgress({});
  assert.deepEqual(lines.map((l) => l.id), ['vocab', 'grammar', 'compare', 'listening', 'reading', 'exam', 'games']);
  for (const l of lines) assert.doesNotMatch(l.line, /NaN|undefined/);
  assert.match(lines.find((l) => l.id === 'exam').line, /^0\/10 /);
});

test('last page survives a localStorage getter that throws (site data blocked)', () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  try {
    assert.equal(loadLastPage(), null);
    assert.doesNotThrow(() => saveLastPage({ path: '/grammar', title: 'Ngữ pháp' }));
  } finally {
    if (had) Object.defineProperty(globalThis, 'localStorage', had);
    else delete globalThis.localStorage;
  }
});
