// The mistakes notebook (every item marked "needs review", by kind). Pure functions over the marks (no React),
// unit-tested in tests/mistakes.test.mjs. HSK 2.0 tests are no longer examined: their "x:" marks are not listed.
import { PAIR_BY_ID, pairTitle } from './compare.js';
import { SECTION3_NAME, sectionOf3, test3ByNo } from './exam3.js';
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

// A 3.0 exam question ("y:<test>:<no>"): links to the question in its section's room (the latest run of that
// section that answered it, else practice with instant grading).
function exam3Item(key) {
  const [, t, no] = key.split(':');
  const test = test3ByNo(t);
  if (!test || !/^\d+$/.test(no)) return null;
  const n = Number(no);
  const section = sectionOf3(test, n);
  if (!section) return null;
  return { key, title: `Thi thử · Đề ${test.test} · câu ${n}`, sub: `Phần ${SECTION3_NAME[section]}`, link: `/exam3/${test.test}/${section}#q${n}`, test: test.test, no: n };
}

// { vocab: [...], grammar, compare, listening, reading, exam }, each item { key, title, sub, link }.
export function mistakesOf(allMarks) {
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
