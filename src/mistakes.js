// The mistakes notebook (every item marked "needs review", by kind) and the exam list's covers. Pure
// functions over the marks and exam attempts (no React), unit-tested in tests/mistakes.test.mjs.
import { PAIR_BY_ID, pairTitle } from './compare.js';
import { SECTION3_NAME, sectionOf3, test3ByNo } from './exam3.js';
import { TESTS, isRight, score300, sectionQuestions, testByNo, testName } from './exam.js';
import { POINT_BY_ID } from './grammar.js';
import { WORD_BY_HANZI } from './lessons.js';
import { QUESTION_BY_ID, promptOf, partById as listeningPart } from './listening.js';
import { PARTS as READING_PARTS, numbered, questionLabel, unitsOf } from './reading.js';

export const MISTAKE_KINDS = [
  { id: 'vocab', label: 'Từ vựng', icon: 'vocab', retry: '/mistakes/vocab' },
  { id: 'grammar', label: 'Ngữ pháp', icon: 'grammar', retry: '/grammar/review' },
  { id: 'compare', label: 'Từ dễ nhầm', icon: 'compare', retry: '/compare/review' },
  { id: 'listening', label: 'Nghe', icon: 'listening', retry: null },
  { id: 'reading', label: 'Đọc', icon: 'reading', retry: null },
  { id: 'exam', label: 'Đề thi', icon: 'exam', retry: null },
];

const cut = (s, n = 40) => (s.length > n ? s.slice(0, n) + '…' : s);

// reading unit id ('p3-001') -> { part, unit }
const READING_UNITS = new Map(READING_PARTS.flatMap((p) => unitsOf(p).map((u) => [u.id, { part: p, unit: u }])));

function readingItem(key) {
  const [unitId, n] = key.slice(2).split('.');
  const found = READING_UNITS.get(unitId);
  if (!found) return null;
  const { part, unit } = found;
  let title;
  if (part.format === 'read') {
    const q = unit.questions[Number(n) - 1];
    if (!q) return null;
    title = questionLabel(numbered(unit), { ...q, n: Number(n) });
  } else if (part.format === 'order') title = unit.sentences.join(' / ');
  else title = unit.items.map((it) => it.text).join(' · ');
  return { key, title: cut(title), sub: `Đọc ${part.id.toUpperCase()} · ${unitId}${n ? ' câu ' + n : ''}`, link: `/reading/${part.id}/review` };
}

function examItem(key, attempts) {
  const [, t, no] = key.split(':');
  const test = testByNo(t);
  if (!test || !/^\d+$/.test(no)) return null;
  const n = Number(no);
  // the latest attempt where it was wrong, else the latest that answered it, else the latest real exam
  // of the test (a blank there was graded wrong)
  const q = ['listening', 'reading', 'writing'].flatMap((sec) => sectionQuestions(test, sec)).find((x) => x.no === n);
  const newest = (list) => list.reduce((best, a) => (!best || (a.at || 0) > (best.at || 0) ? a : best), null);
  const mine = attempts.filter((a) => a.test === test.test && !a.legacy && a.answers);
  const answered = mine.filter((a) => a.answers[n] !== undefined);
  const latest =
    newest(answered.filter((a) => q && q.kind !== 'free' && !isRight(q, a.answers[n]))) || newest(answered) || newest(mine.filter((a) => a.mode === 'real'));
  const section = n <= 45 ? 'Nghe' : n <= 85 ? 'Đọc' : 'Viết';
  return { key, title: `${testName(test)} · câu ${n}`, sub: `Phần ${section}`, link: latest ? `/exam/review/${latest.id}#q${n}` : `/exam/${test.test}/study`, test: test.test, no: n };
}

// A 3.0 exam question ("y:<test>:<no>"): sorted after the 2.0 tests, linking to the question in the test's page.
function exam3Item(key) {
  const [, t, no] = key.split(':');
  const test = test3ByNo(t);
  if (!test || !/^\d+$/.test(no)) return null;
  const n = Number(no);
  const section = sectionOf3(test, n);
  if (!section) return null;
  return { key, title: `HSK 3.0 · Đề ${test.test} · câu ${n}`, sub: `Phần ${SECTION3_NAME[section]}`, link: `/exam3/${test.test}#q${n}`, test: 100 + test.test, no: n };
}

// { vocab: [...], grammar, compare, listening, reading, exam }, each item { key, title, sub, link }.
export function mistakesOf(allMarks, attempts = []) {
  const out = Object.fromEntries(MISTAKE_KINDS.map((k) => [k.id, []]));
  for (const [key, v] of Object.entries(allMarks || {})) {
    if (!v || v.s !== 'r') continue;
    const p = key.slice(0, 2);
    let item = null;
    let kind = null;
    if (!key.includes(':')) {
      const w = WORD_BY_HANZI[key];
      if (w) [kind, item] = ['vocab', { key, title: w[0], sub: `${w[1]} · ${w[2]}`, link: '/word/' + encodeURIComponent(w[0]) }];
    } else if (p === 'g:') {
      const pt = POINT_BY_ID[key.slice(2)];
      if (pt) [kind, item] = ['grammar', { key, title: pt.title, sub: pt.pattern, link: '/grammar#' + pt.id }];
    } else if (p === 'c:') {
      const pr = PAIR_BY_ID[key.slice(2)];
      if (pr) [kind, item] = ['compare', { key, title: pairTitle(pr), sub: pr.common ? cut(pr.common, 60) : '', link: '/compare#' + pr.id }];
    } else if (p === 'l:') {
      const q = QUESTION_BY_ID[key.slice(2)];
      const part = q && listeningPart(q.partId);
      if (part) [kind, item] = ['listening', { key, title: cut(promptOf(part, q)), sub: `Nghe ${q.partId.toUpperCase()} · ${q.id}`, link: `/listening/${q.partId}/review` }];
    } else if (p === 'r:') {
      item = readingItem(key);
      if (item) kind = 'reading';
    } else if (p === 'x:') {
      item = examItem(key, attempts);
      if (item) kind = 'exam';
    } else if (p === 'y:') {
      item = exam3Item(key);
      if (item) kind = 'exam';
    }
    if (kind) out[kind].push(item);
  }
  out.exam.sort((a, b) => a.test - b.test || a.no - b.no);
  for (const k of ['listening', 'reading', 'grammar', 'compare']) out[k].sort((a, b) => (a.key < b.key ? -1 : 1));
  return out;
}

// { [test]: { count, best, pass } }: attempts of each test, its best real-exam score out of 300 (null if
// none) and whether a real exam passed (an old attempt without writing passes at 120/200).
export function examCovers(attempts) {
  const out = {};
  for (const a of attempts || []) {
    if (a.bestTotal !== undefined && !a.scores) continue; // an old best-score record, not an attempt
    const c = (out[a.test] ||= { count: 0, best: null, pass: false });
    c.count++;
    const s = a.mode === 'real' ? score300(a) : null;
    if (s && (c.best === null || s.total > c.best)) c.best = s.total;
    if (s && s.pass) c.pass = true;
  }
  return out;
}

export const EXAM_FILTERS = [
  ['all', 'Tất cả'],
  ['hanban', 'Hanban'],
  ['book', 'Sách mô phỏng'],
  ['todo', 'Chưa làm'],
];
export const filterTests = (tests, filter, covers) =>
  (tests || TESTS).filter((t) => (filter === 'hanban' || filter === 'book' ? t.source === filter : filter === 'todo' ? !covers[t.test] : true));
