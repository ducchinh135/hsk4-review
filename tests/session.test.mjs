// Unit tests for the flashcard session and the word search. Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gradeCard, isDone, pickSessionWords, startSession } from '../src/session.js';

const W = (h) => [h, h + 'py', h + ' nghĩa', h + '。'];
const words = ['甲', '乙', '丙', '丁', '戊'].map(W);
const marks = { 甲: 'k', 乙: 'r', 丙: '', 丁: 'r', 戊: '' };
const getMark = (h) => marks[h] || '';
const keep = (a) => a; // no shuffle, so results are predictable

test('pickSessionWords() takes needs-review and new words by default, capped at size', () => {
  assert.deepEqual(pickSessionWords(words, getMark, 'due', 20, keep).map((w) => w[0]), ['乙', '丙', '丁', '戊']);
  assert.deepEqual(pickSessionWords(words, getMark, 'due', 2, keep).map((w) => w[0]), ['乙', '丙']);
});

test('pickSessionWords() can take only needs-review words, or the whole lesson', () => {
  assert.deepEqual(pickSessionWords(words, getMark, 'review', 20, keep).map((w) => w[0]), ['乙', '丁']);
  assert.equal(pickSessionWords(words, getMark, 'all', 20, keep).length, 5);
});

test('pickSessionWords() falls back to the whole lesson when the source is empty', () => {
  assert.equal(pickSessionWords(words, () => 'k', 'due', 20, keep).length, 5);
});

test('a session ends after every card is graded, counting each grade', () => {
  let s = startSession(words.slice(0, 2));
  assert.equal(isDone(s), false);
  s = gradeCard(s, 'good');
  s = gradeCard(s, 'hard');
  assert.equal(isDone(s), true);
  assert.deepEqual(s.tally, { again: 0, hard: 1, good: 1 });
  assert.equal(s.total, 2);
});

test('"again" sends the card to the end of the session once', () => {
  let s = startSession(words.slice(0, 2));
  s = gradeCard(s, 'again');
  assert.equal(s.queue[s.pos][0], '乙');
  s = gradeCard(s, 'good');
  assert.equal(s.queue[s.pos][0], '甲');
  s = gradeCard(s, 'again'); // second miss: no further repeat
  assert.equal(isDone(s), true);
  assert.deepEqual(s.tally, { again: 2, hard: 0, good: 1 });
});

import { matchesWord, foldText } from '../src/search.js';

test('foldText() drops tone marks and case, and turns ü into u', () => {
  assert.equal(foldText('Dǎban'), 'daban');
  assert.equal(foldText('lǜshī'), 'lushi');
});

test('matchesWord() finds a word by hanzi, by pinyin with or without tones and spaces, or by meaning', () => {
  const w = ['打扮', 'dǎban', 'trang điểm, ăn diện'];
  for (const q of ['打', 'dǎban', 'daban', 'da ban', 'DABAN', 'trang diem', 'ăn diện', '']) assert.equal(matchesWord(w, q), true, q);
  for (const q of ['邀', 'yaoqing', 'mời']) assert.equal(matchesWord(w, q), false, q);
});
