// Unit tests for the last practice run kept per lesson and exercise type. Run: npm run test:unit
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
const { loadVocabRuns, saveVocabRun } = await import('../src/vocabRuns.js');
const { cardSides } = await import('../src/deck.js');

beforeEach(() => mem.clear());

test('saveVocabRun() keeps the last run of each type per lesson; loadVocabRuns() reads it back', () => {
  assert.deepEqual(loadVocabRuns('L1'), {});
  saveVocabRun('L1', 'meaning', { score: 3, answered: 5, n: 10 }, 100);
  saveVocabRun('L1', 'meaning', { score: 8, answered: 10, n: 10 }, 200);
  saveVocabRun('L1', 'hanzi', { score: 1, answered: 1, n: 10 }, 300);
  saveVocabRun('L2', 'fill', { score: 2, answered: 2, n: 4 }, 400);
  assert.deepEqual(loadVocabRuns('L1'), { meaning: { score: 8, answered: 10, n: 10, at: 200 }, hanzi: { score: 1, answered: 1, n: 10, at: 300 } });
  assert.deepEqual(Object.keys(loadVocabRuns('L2')), ['fill']);
});

test('saveVocabRun() ignores a run with nothing answered; bad stored data reads as empty', () => {
  assert.equal(saveVocabRun('L1', 'meaning', { score: 0, answered: 0, n: 10 }), null);
  assert.deepEqual(loadVocabRuns('L1'), {});
  mem.set('hsk4_vocab_runs', '{broken');
  assert.deepEqual(loadVocabRuns('L1'), {});
  mem.set('hsk4_vocab_runs', '[1,2]');
  assert.deepEqual(loadVocabRuns('L1'), {});
});

test('cardSides(): ZH or VI first, the word or its example; a word with no example shows itself', () => {
  const w = ['印象', 'yìnxiàng', 'ấn tượng (dt)', '他给我的印象很好。', 'Anh ấy để lại ấn tượng tốt.'];
  assert.deepEqual(cardSides(w, 'zh', 'word'), { front: { big: '印象', small: '', han: true }, back: { big: 'ấn tượng (dt)', small: '印象 · yìnxiàng', han: false }, example: false });
  assert.deepEqual(cardSides(w, 'vi', 'word'), { front: { big: 'ấn tượng (dt)', small: '', han: false }, back: { big: '印象', small: 'yìnxiàng', han: true }, example: false });
  const ex = cardSides(w, 'zh', 'example');
  assert.equal(ex.example, true);
  assert.equal(ex.front.big, '他给我的印象很好。');
  assert.equal(ex.back.big, 'Anh ấy để lại ấn tượng tốt.');
  assert.equal(ex.back.small, '印象 · yìnxiàng · ấn tượng (dt)');
  assert.equal(cardSides(w, 'vi', 'example').front.big, 'Anh ấy để lại ấn tượng tốt.');
  assert.equal(cardSides(w.slice(0, 3), 'zh', 'example').front.big, '印象');
});
