// Unit tests for the HSK 3.0 additions (升级指南): extra words per lesson and the speaking/writing data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import V3 from '../src/data/vocab-v3.json' with { type: 'json' };
import { VOCAB, isV3, V3_HANZI } from '../src/lessons.js';

const isText = (s) => typeof s === 'string' && s.trim() !== '';

test('every lesson in vocab-v3.json has exactly 10 well-formed words', () => {
  for (const [lesson, rows] of Object.entries(V3)) {
    assert.ok(VOCAB[lesson], lesson + ' must exist in vocab.json');
    assert.equal(rows.length, 10, lesson + ' needs 10 words');
    rows.forEach((r) => {
      assert.equal(r.length, 7, r[0] + ' needs [hanzi, pinyin, meaning, zh, vi, phrases, sentences]');
      r.slice(0, 5).forEach((x) => assert.ok(isText(x), r[0] + ' has an empty field'));
      assert.equal(r[5].length, 2, r[0] + ' needs 2 phrases');
      assert.equal(r[6].length, 2, r[0] + ' needs 2 extra sentences');
      assert.ok(r[5].every((p) => p.length === 3 && p.every(isText)), r[0] + ' phrases');
      assert.ok(r[6].every((s) => s.length === 2 && s.every(isText)), r[0] + ' sentences');
    });
  }
});

test('no hanzi repeats inside vocab-v3.json, and none already sits in vocab.json', () => {
  const rows = Object.values(V3).flat();
  const hanzi = rows.map((r) => r[0]);
  assert.equal(new Set(hanzi).size, hanzi.length);
  const old = new Set(Object.values(JSON.parse(JSON.stringify(VOCAB))).flatMap((l) => l.words.filter((w) => !V3_HANZI.has(w[0])).map((w) => w[0])));
  hanzi.forEach((h) => assert.ok(!old.has(h), h + ' is already a textbook word'));
});

test('v3 words are the last 10 words of their lesson and are flagged', () => {
  assert.equal(isV3('感'), true);
  assert.equal(isV3('法律'), false);
  assert.deepEqual(VOCAB.L1.words.slice(-10).map((w) => w[0]), V3.L1.map((r) => r[0]));
});

import { GRAMMAR, lessonOf } from '../src/grammar.js';

test('every lesson with HSK 3.0 grammar has exactly 3 flagged points, ids N.6 to N.8, at the end', () => {
  for (const [lesson, points] of Object.entries(GRAMMAR)) {
    const v3 = points.filter((p) => p.v3);
    if (!v3.length) continue;
    const n = lesson.slice(1);
    assert.deepEqual(v3.map((p) => p.id), [`${n}.6`, `${n}.7`, `${n}.8`]);
    assert.deepEqual(points.slice(-3).map((p) => p.id), v3.map((p) => p.id));
    v3.forEach((p) => assert.equal(lessonOf(p.id), lesson));
  }
  assert.ok(GRAMMAR.L1.some((p) => p.v3), 'lesson 1 has its HSK 3.0 points');
});

import OUTPUT from '../src/data/output-v3.json' with { type: 'json' };
import { outputOf, validateOutput } from '../src/output.js';
import { matchRoute } from '../src/routes.js';

test('the speaking and writing data is valid, and lessons without it return null', () => {
  assert.deepEqual(validateOutput(OUTPUT, Object.keys(VOCAB)), []);
  assert.ok(outputOf('L1').speak.prompt.length >= 1 && outputOf('L1').write.sample.length >= 1);
  assert.equal(outputOf('L20'), null);
  assert.ok(validateOutput({ L1: { speak: {}, write: {} } }, ['L1']).length > 0);
});

test('/speaking is its own page', () => {
  assert.deepEqual(matchRoute('/speaking'), { page: 'speaking', params: {}, path: '/speaking' });
  assert.equal(matchRoute('/speaking/x').path, '/speaking');
});

import { countHan, clock, SPEAK_SECONDS, WRITE_MIN } from '../src/output.js';

test('countHan counts only Chinese characters', () => {
  assert.equal(countHan(''), 0);
  assert.equal(countHan('我今年20岁，是青年。 abc'), 7);
  assert.equal(countHan('，。！？ 123'), 0);
  assert.equal(WRITE_MIN, 80);
});

test('clock formats the speaking timer', () => {
  assert.equal(clock(SPEAK_SECONDS), '2:00');
  assert.equal(clock(59), '0:59');
  assert.equal(clock(0), '0:00');
});
