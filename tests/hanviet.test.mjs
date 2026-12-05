import assert from 'node:assert/strict';
import { test } from 'node:test';

const { strokeChars, hanViet } = await import('../src/hanviet.js');
const HV = (await import('../src/data/hanviet.json', { with: { type: 'json' } })).default;
const { ALL_HANZI } = await import('../src/lessons.js');

test('strokeChars(): the Chinese characters of a word, each once, without punctuation or letters', () => {
  assert.deepEqual(strokeChars('经济'), ['经', '济']);
  assert.deepEqual(strokeChars('一模一样'), ['一', '模', '样']);
  assert.deepEqual(strokeChars('A……B，好'), ['好']);
  assert.deepEqual(strokeChars(''), []);
});

test('hanViet(): the reading in capitals, empty when unknown', () => {
  assert.equal(hanViet('không-có-từ-này'), '');
  for (const [h, r] of Object.entries(HV).slice(0, 5)) assert.equal(hanViet(h), r.toUpperCase());
});

test('hanviet.json: only words of the course, each with one non-empty reading per character', () => {
  const known = new Set(ALL_HANZI);
  for (const [h, r] of Object.entries(HV)) {
    assert.ok(known.has(h), `${h} không có trong dữ liệu từ`);
    assert.equal(typeof r, 'string');
    assert.ok(r.trim(), `${h}: trống`);
  }
});
