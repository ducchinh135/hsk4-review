// HSK 4 under the 3.0 standard: 10 full tests (32 listening, 32 reading, 6 writing questions), with no React
// so Node tests can use it. Each section is worth 100 points (300 in all, pass from 180); every question
// carries its own point value. Tests are built from data-raw by scripts/build-exam3.mjs.
import T01 from './data/exams/hsk3-01.json' with { type: 'json' };
import T02 from './data/exams/hsk3-02.json' with { type: 'json' };
import T03 from './data/exams/hsk3-03.json' with { type: 'json' };
import T04 from './data/exams/hsk3-04.json' with { type: 'json' };
import T05 from './data/exams/hsk3-05.json' with { type: 'json' };
import T06 from './data/exams/hsk3-06.json' with { type: 'json' };
import T07 from './data/exams/hsk3-07.json' with { type: 'json' };
import T08 from './data/exams/hsk3-08.json' with { type: 'json' };
import T09 from './data/exams/hsk3-09.json' with { type: 'json' };
import T10 from './data/exams/hsk3-10.json' with { type: 'json' };
import { store } from './store.js';

export const TESTS3 = [T01, T02, T03, T04, T05, T06, T07, T08, T09, T10];
export const test3ByNo = (n) => TESTS3.find((t) => t.test === Number(n));
export const SECTIONS3 = ['listening', 'reading', 'writing'];
export const SECTION3_NAME = { listening: 'Nghe', reading: 'Đọc', writing: 'Viết' };
export const PASS3 = 180;
export const ESSAY_MIN = 80;
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const questions3 = (test, section) => test[section];
// A reading question is graded by its option index; a writing one is marked by the learner ('ok' earns its points).
export const isAnswered3 = (q, a, section) => (section === 'writing' ? String(a || '').trim() !== '' : a !== undefined);

// Reading part 1 and 3 blanks share a word bank (and a passage): the screens of a section as lists of questions.
export function blocks3(test, section) {
  const out = [];
  for (const q of test[section]) {
    const last = out[out.length - 1];
    if (q.group && last && last[0].group === q.group) last.push(q);
    else out.push([q]);
  }
  return out;
}

// Number of Chinese characters in a text (the count under the essay box).
export const hanCount3 = (s) => (String(s || '').match(/[一-鿿]/g) || []).length;

// Points of one section: answers is { [no]: index }, marks is { [no]: 'ok' | 'no' } for the writing questions.
export function gradeSection3(test, section, answers = {}, marks = {}) {
  const qs = test[section];
  const total = qs.reduce((s, q) => s + q.point, 0);
  const byNo = {};
  let score = 0;
  let right = 0;
  for (const q of qs) {
    const ok = section === 'writing' ? marks[q.no] === 'ok' : answers[q.no] === q.answer;
    byNo[q.no] = ok;
    if (ok) {
      score += q.point;
      right += 1;
    }
  }
  return { score, total, right, count: qs.length, byNo };
}

export function gradeTest3(test, answers = {}, marks = {}) {
  const g = Object.fromEntries(SECTIONS3.map((s) => [s, gradeSection3(test, s, answers, marks)]));
  const total = SECTIONS3.reduce((s, k) => s + g[k].score, 0);
  return { ...g, total, pass: total >= PASS3 };
}

// A run is the whole test ('full') or one section on its own, each with its own clock and pass mark
// (a section: 100 points, pass from 60; the whole test: 300, pass from 180).
export const PARTS3 = ['full', ...SECTIONS3];
export const PART3_NAME = { full: 'Cả đề', listening: 'Nghe hiểu', reading: 'Đọc hiểu', writing: 'Viết' };
export const SECTION3_ZH = { listening: '听力', reading: '阅读', writing: '书写' };
export const SECTION_PASS3 = 60;
export const partSections3 = (part) => (part === 'full' ? SECTIONS3 : SECTIONS3.includes(part) ? [part] : []);
export const partMinutes3 = (test, part) => partSections3(part).reduce((m, s) => m + test.minutes[s], 0);
export const partCount3 = (test, part) => partSections3(part).reduce((m, s) => m + test[s].length, 0);
export const partMax3 = (part) => partSections3(part).length * 100;
export const partPass3 = (part) => (part === 'full' ? PASS3 : SECTION_PASS3);

// Grade of a run: the sections it covers and their sum.
export function gradePart3(test, part, answers = {}, marks = {}) {
  const g = gradeTest3(test, answers, marks);
  const total = partSections3(part).reduce((s, k) => s + g[k].score, 0);
  return { ...g, total, max: partMax3(part), pass: total >= partPass3(part) };
}

// The parts (第一部分 …) of a section, with their question numbers: [{ section, part, from, to, nos }].
export function parts3(test, sections = SECTIONS3) {
  const out = [];
  for (const s of sections) {
    for (const q of test[s]) {
      const last = out[out.length - 1];
      if (last && last.section === s && last.part === q.part) {
        last.nos.push(q.no);
        last.to = q.no;
      } else out.push({ section: s, part: q.part, from: q.no, to: q.no, nos: [q.no] });
    }
  }
  return out;
}

// What a part asks for, shown above its questions.
export function partHint3(section, part, kind) {
  if (section === 'listening') return part === 1 ? 'Nghe đoạn ngắn, chọn đáp án đúng (A–D).' : 'Nghe đoạn hội thoại / bài nói, chọn đáp án đúng (A–D).';
  if (section === 'reading') return kind === 'match' ? (part === 3 ? 'Đọc đoạn văn, chọn từ điền vào chỗ trống (A–F).' : 'Chọn từ điền vào chỗ trống (A–F).') : 'Đọc đoạn văn, chọn đáp án đúng (A–D).';
  return part === 1 ? 'Dùng từ cho sẵn, nhìn ảnh viết một câu.' : `Viết một đoạn văn theo đề, ít nhất ${ESSAY_MIN} chữ Hán.`;
}

// What was done on each test, kept under one key per test: the last attempt and the best total.
// { at, answers, marks, texts, scores: { listening, reading, writing }, total, best, lastReal?: { at, total } }
const key = (n) => `hsk4_exam3_${Number(n)}`;
export function loadResult3(n) {
  try {
    const r = JSON.parse(store.getItem(key(n)) || 'null');
    return r && typeof r === 'object' ? r : null;
  } catch {
    return null;
  }
}
export function saveResult3(n, { answers, marks, texts, real }, grade) {
  const prev = loadResult3(n);
  // the last real exam is kept apart, so a practice run after it does not hide it from the dashboard
  const lastReal = real === undefined ? (prev && prev.lastReal) || undefined : real ? { at: Date.now(), total: grade.total } : (prev && prev.lastReal) || undefined;
  const next = {
    ...(lastReal ? { lastReal } : {}),
    at: Date.now(),
    answers,
    marks,
    texts,
    scores: Object.fromEntries(SECTIONS3.map((s) => [s, grade[s].score])),
    total: grade.total,
    best: Math.max(grade.total, prev ? prev.best || 0 : 0),
  };
  try {
    store.setItem(key(n), JSON.stringify(next));
  } catch {
    /* storage unavailable: the result is just not remembered */
  }
  return next;
}

// Every handed-in run of a test, newest first (at most HISTORY3_MAX), kept with the test's result:
// { at, part, mode, scores: { [section]: points }, total, max, answers, marks, texts } (only that run's questions).
export const HISTORY3_MAX = 20;
export const history3 = (n) => {
  const r = loadResult3(n);
  return r && Array.isArray(r.history) ? r.history : [];
};
const pick = (obj, nos) => Object.fromEntries(Object.entries(obj || {}).filter(([k]) => nos.has(Number(k))));

// Keep a handed-in run: added to the history; a whole-test run is also the test's last result (and best total).
// `at` is given when a run already kept is graded again (writing marked later): it keeps its time and does not
// count as a new real exam.
export function recordAttempt3(test, { part, mode, answers, marks, texts }, grade, at) {
  const again = at !== undefined;
  if (!again) at = Date.now();
  const n = test.test;
  const secs = partSections3(part);
  const nos = new Set(secs.flatMap((s) => test[s].map((q) => q.no)));
  const entry = {
    at,
    part,
    mode,
    scores: Object.fromEntries(secs.map((s) => [s, grade[s].score])),
    total: grade.total,
    max: partMax3(part),
    answers: pick(answers, nos),
    marks: pick(marks, nos),
    texts: pick(texts, nos),
  };
  const before = history3(n);
  let base = loadResult3(n);
  if (part === 'full') base = saveResult3(n, { answers, marks, texts, real: again ? undefined : mode === 'real' }, grade);
  // graded again: the run keeps its place; else it is the newest
  const history = (again ? before.map((h) => (h.at === at ? entry : h)) : [entry, ...before]).slice(0, HISTORY3_MAX);
  const next = { ...(base || {}), history };
  try {
    store.setItem(key(n), JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
  return entry;
}

// The writing self-marks of a run changed after handing it in: its score is graded again.
export function remarkAttempt3(test, at, marks) {
  const r = loadResult3(test.test);
  const h = r && Array.isArray(r.history) ? r.history.find((x) => x.at === at) : null;
  if (!h) return null;
  return recordAttempt3(test, { part: h.part, mode: h.mode, answers: h.answers, marks: { ...h.marks, ...marks }, texts: h.texts }, gradePart3(test, h.part, h.answers, { ...h.marks, ...marks }), at);
}

// Mark key of question `no` of test `t` (marks are shared with the notebook of mistakes): "y:<test>:<no>".
export const examKey3 = (t, no) => `y:${Number(t)}:${no}`;
export const sectionOf3 = (test, no) => SECTIONS3.find((s) => test[s].some((q) => q.no === no)) || null;
export const minutes3 = (test) => test.minutes.listening + test.minutes.reading + test.minutes.writing;
export const mmss3 = (sec) => {
  const t = Math.max(0, Math.round(sec));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

// A test left half way is kept so that a reload or a closed tab carries on where it was:
// { mode: 'study' | 'real', part, answers, marks, texts, endAt (real: the time the clock runs out) }; a draft
// from before parts existed is a whole-test run.
const draftKey = (n) => `hsk4_exam3_draft_${Number(n)}`;
export function loadDraft3(n) {
  try {
    const d = JSON.parse(store.getItem(draftKey(n)) || 'null');
    if (!d || typeof d !== 'object' || (d.mode !== 'study' && d.mode !== 'real')) return null;
    return { ...d, part: PARTS3.includes(d.part) ? d.part : 'full' };
  } catch {
    return null;
  }
}
export function saveDraft3(n, d) {
  try {
    store.setItem(draftKey(n), JSON.stringify(d));
  } catch {
    /* storage unavailable: the draft is just not kept */
  }
}
export function clearDraft3(n) {
  try {
    store.removeItem(draftKey(n));
  } catch {
    /* nothing to clear */
  }
}

// The latest real (timed) HSK 3.0 exam over all tests: { test, at, total, pass } or null; and how many tests have one.
export function latestReal3() {
  let best = null;
  let tested = 0;
  for (const t of TESTS3) {
    const r = loadResult3(t.test);
    if (!r || !r.lastReal) continue;
    tested += 1;
    if (!best || r.lastReal.at > best.at) best = { test: t.test, at: r.lastReal.at, total: r.lastReal.total, pass: r.lastReal.total >= PASS3 };
  }
  return { latest: best, tested };
}
