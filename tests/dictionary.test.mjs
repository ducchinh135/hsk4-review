// Unit tests for the dictionary search and word pages. Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildIndex, getIndex, searchAll, wordInfo } from '../src/dictionary.js';

const words = [
  ['经验', 'jīngyàn', 'kinh nghiệm (dt)', '他很有经验。', 'Anh ấy rất có kinh nghiệm.', [['工作经验', 'gōngzuò jīngyàn', 'kinh nghiệm làm việc']], [['向有经验的人学习。', 'Học người có kinh nghiệm.']]],
  ['经历', 'jīnglì', 'trải qua; trải nghiệm', '他经历过很多事。', 'Anh ấy từng trải qua nhiều chuyện.'],
  ['爱', 'ài', 'yêu', '我爱你。', 'Tôi yêu bạn.'],
];
const lessons = { 经验: 'L1', 经历: 'L1', 爱: 'L2' };
const points = [
  { id: '1.1', title: '不仅……也/还/而且……', pattern: '不仅 + A，也 + B', meaning: 'Không chỉ A mà còn B', examples: [['他不仅有经验，还很努力。', 'Tā bùjǐn yǒu jīngyàn.', 'Anh ấy không chỉ có kinh nghiệm.']] },
  { id: '2.1', title: '把字句', pattern: '把 + O + V', meaning: 'Câu chữ 把', examples: [['请把门关上。', 'Qǐng bǎ mén guānshàng.', 'Hãy đóng cửa lại.']] },
];
const pairs = [
  { id: '001', letter: 'A', words: [['爱', 'ài'], ['喜欢', 'xǐhuan']] },
  { id: '045', letter: 'J', words: [['经验', 'jīngyàn'], ['经历', 'jīnglì']] },
];
const tests = [
  {
    test: 3,
    reading: {
      part1: { sets: [{ range: [46, 46], words: ['经验', '改变'], items: [{ no: 46, text: '他工作很有___。', answer: 0, vi: 'Anh ấy làm việc rất có kinh nghiệm.' }] }] },
      part2: { questions: [] },
      part3: { passages: [{ range: [66, 66], text: '这位老师有三十年教学经验。', vi: 'Thầy giáo này có ba mươi năm kinh nghiệm giảng dạy.', questions: [{ no: 66, text: 'x', options: [], answer: 0 }] }] },
    },
    listening: {
      part1: { questions: [{ no: 1, statement: 's', answer: true, script: [{ who: 'N', text: '我没有经验。' }] }] },
      part2: { questions: [] },
      part3: { questions: [] },
    },
  },
];
const idx = buildIndex({ words, lessons, points, pairs, tests });

test('searchAll() finds words by hanzi, toneless pinyin and unaccented Vietnamese', () => {
  assert.equal(searchAll(idx, '经验').words[0][0], '经验');
  assert.equal(searchAll(idx, 'jingyan').words[0][0], '经验');
  assert.equal(searchAll(idx, 'jīng yàn').words[0][0], '经验');
  assert.equal(searchAll(idx, 'kinh nghiem').words[0][0], '经验');
  assert.equal(searchAll(idx, 'yeu').words[0][0], '爱');
});

test('searchAll() puts an exact match before a partial one', () => {
  const r = searchAll(idx, 'jing');
  assert.equal(r.words.length, 2);
  assert.equal(searchAll(idx, 'ai').words[0][0], '爱');
});

test('searchAll() groups grammar points, confusable pairs and example sentences', () => {
  const r = searchAll(idx, '经验');
  assert.deepEqual(searchAll(idx, '不仅').points.map((p) => p.id), ['1.1']);
  assert.deepEqual(r.points, [], 'grammar is found by title and pattern, its examples show as sentences');
  assert.deepEqual(r.pairs.map((p) => p.id), ['045']);
  const srcs = new Set(r.sentences.map((s) => s.src));
  assert.deepEqual([...srcs].sort(), ['exam', 'grammar', 'vocab']);
  assert.equal(searchAll(idx, 'cau chu').points[0].id, '2.1');
});

test('searchAll() on an empty or blank query returns nothing', () => {
  for (const q of ['', '   ', '\t', undefined, null]) {
    const r = searchAll(idx, q);
    assert.deepEqual([r.words, r.points, r.pairs, r.sentences], [[], [], [], []], String(q));
    assert.equal(r.total, 0);
  }
});

test('searchAll() skips example sentences for a one-letter Latin query but not for a hanzi', () => {
  assert.equal(searchAll(idx, 'a').sentences.length, 0);
  assert.ok(searchAll(idx, '爱').sentences.length > 0);
});

test('searchAll() does not choke on special characters', () => {
  for (const q of ['(', '[', '.*', '\\', '%', '+++', '😀']) assert.doesNotThrow(() => searchAll(idx, q), q);
});

test('searchAll() caps every group', () => {
  const many = Array.from({ length: 100 }, (_, i) => ['字' + i, 'zi', 'chữ ' + i, '字' + i, 'chữ']);
  const big = buildIndex({ words: many, lessons: {}, points: [], pairs: [], tests: [] });
  assert.equal(searchAll(big, 'zi', { limit: 7 }).words.length, 7);
  assert.equal(searchAll(big, 'zi').words.length, 40);
});

test('wordInfo() gathers the word, its lesson, groups, grammar points and exam sentences', () => {
  const info = wordInfo(idx, '经验');
  assert.equal(info.word[0], '经验');
  assert.equal(info.lesson, 'L1');
  assert.deepEqual(info.pairs.map((p) => p.id), ['045']);
  assert.deepEqual(info.points.map((p) => p.id), ['1.1']);
  const exam = info.exam;
  assert.equal(exam.length, 3);
  assert.ok(exam.every((s) => s.test === 3 && s.zh.includes('经验')));
  assert.ok(exam.some((s) => s.zh === '他工作很有经验。'), 'the blank is filled in');
});

test('wordInfo() of a word outside the data has no word but may still have related items', () => {
  const none = wordInfo(idx, '喜欢');
  assert.equal(none.word, null);
  assert.deepEqual(none.pairs.map((p) => p.id), ['001']);
  const lost = wordInfo(idx, '不存在');
  assert.equal(lost.word, null);
  assert.deepEqual([lost.pairs, lost.points, lost.exam], [[], [], []]);
  assert.doesNotThrow(() => wordInfo(idx, ''));
  assert.doesNotThrow(() => wordInfo(idx, undefined));
});

test('wordInfo() shows at most 10 exam sentences', () => {
  const t = { test: 1, reading: { part1: { sets: [] }, part2: { questions: [] }, part3: { passages: Array.from({ length: 15 }, (_, i) => ({ range: [i, i], text: '经验' + i, questions: [{ no: i }] })) } }, listening: { part1: { questions: [] }, part2: { questions: [] }, part3: { questions: [] } } };
  const big = buildIndex({ words, lessons, points: [], pairs: [], tests: [t] });
  assert.equal(wordInfo(big, '经验').exam.length, 10);
});

test('getIndex() builds the real index once and finds real data', () => {
  const real = getIndex();
  assert.equal(getIndex(), real);
  assert.equal(searchAll(real, 'jingyan').words[0][0], '经验');
  assert.ok(searchAll(real, 'kinh nghiem').words.length > 0);
  assert.ok(wordInfo(real, '经验').exam.length > 0);
});

test('a passage is cut into sentences and a repeated passage shows once', () => {
  const p = { range: [1, 1], text: '他很有经验。他也很努力！', vi: 'x', questions: [{ no: 1 }] };
  const t = { test: 2, reading: { part1: { sets: [] }, part2: { questions: [] }, part3: { passages: [p, { ...p, questions: [{ no: 2 }] }] } }, listening: { part1: { questions: [] }, part2: { questions: [] }, part3: { questions: [] } } };
  const big = buildIndex({ words, lessons, points: [], pairs: [], tests: [t] });
  assert.deepEqual(wordInfo(big, '经验').exam.map((s) => s.zh), ['他很有经验。']);
  assert.equal(searchAll(big, '努力').sentences.length, 1);
});

test('searchAll() ignores apostrophes in pinyin, internal spaces in hanzi, and punctuation-only queries', () => {
  const w = buildIndex({ words: [['答案', "dá'àn", 'đáp án, (kết quả)', '这是答案。', 'Đây là đáp án.']], lessons: {}, points: [], pairs: [], tests: [] });
  assert.equal(searchAll(w, 'daan').words.length, 1);
  assert.equal(searchAll(w, "da'an").words.length, 1);
  assert.equal(searchAll(w, '答 案').words.length, 1);
  for (const q of [',', '(', '/', ';', '…']) assert.equal(searchAll(w, q).total, 0, q);
});
