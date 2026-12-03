// Full-test practice (the listening and reading sections of the 10 mock HSK 4 tests of
// 汉语水平考试模拟试题集), with no React so Node tests can use it. Questions 1-45 are the listening
// section, 46-85 the reading section (writing is not included).
import T01 from './data/exams/hsk4-01.json' with { type: 'json' };
import T02 from './data/exams/hsk4-02.json' with { type: 'json' };
import T03 from './data/exams/hsk4-03.json' with { type: 'json' };
import T04 from './data/exams/hsk4-04.json' with { type: 'json' };
import T05 from './data/exams/hsk4-05.json' with { type: 'json' };
import T06 from './data/exams/hsk4-06.json' with { type: 'json' };
import T07 from './data/exams/hsk4-07.json' with { type: 'json' };
import T08 from './data/exams/hsk4-08.json' with { type: 'json' };
import T09 from './data/exams/hsk4-09.json' with { type: 'json' };
import T10 from './data/exams/hsk4-10.json' with { type: 'json' };

import L01 from './data/exams/hsk4-listening-01.json' with { type: 'json' };
import L02 from './data/exams/hsk4-listening-02.json' with { type: 'json' };
import L03 from './data/exams/hsk4-listening-03.json' with { type: 'json' };
import L04 from './data/exams/hsk4-listening-04.json' with { type: 'json' };
import L05 from './data/exams/hsk4-listening-05.json' with { type: 'json' };
import L06 from './data/exams/hsk4-listening-06.json' with { type: 'json' };
import L07 from './data/exams/hsk4-listening-07.json' with { type: 'json' };
import L08 from './data/exams/hsk4-listening-08.json' with { type: 'json' };
import L09 from './data/exams/hsk4-listening-09.json' with { type: 'json' };
import L10 from './data/exams/hsk4-listening-10.json' with { type: 'json' };
import W01 from './data/exams/hsk4-writing-01.json' with { type: 'json' };
import W02 from './data/exams/hsk4-writing-02.json' with { type: 'json' };
import W03 from './data/exams/hsk4-writing-03.json' with { type: 'json' };
import W04 from './data/exams/hsk4-writing-04.json' with { type: 'json' };
import W05 from './data/exams/hsk4-writing-05.json' with { type: 'json' };
import W06 from './data/exams/hsk4-writing-06.json' with { type: 'json' };
import W07 from './data/exams/hsk4-writing-07.json' with { type: 'json' };
import W08 from './data/exams/hsk4-writing-08.json' with { type: 'json' };
import W09 from './data/exams/hsk4-writing-09.json' with { type: 'json' };
import W10 from './data/exams/hsk4-writing-10.json' with { type: 'json' };
// The official Hanban papers: one file each, with reading, listening and writing together.
import HH41002 from './data/exams/hsk4-hanban-H41002.json' with { type: 'json' };
import HH41003 from './data/exams/hsk4-hanban-H41003.json' with { type: 'json' };
import HH41004 from './data/exams/hsk4-hanban-H41004.json' with { type: 'json' };
import HH41005 from './data/exams/hsk4-hanban-H41005.json' with { type: 'json' };
import HH41006 from './data/exams/hsk4-hanban-H41006.json' with { type: 'json' };
import HH41007 from './data/exams/hsk4-hanban-H41007.json' with { type: 'json' };
import HH41008 from './data/exams/hsk4-hanban-H41008.json' with { type: 'json' };
import HH41009 from './data/exams/hsk4-hanban-H41009.json' with { type: 'json' };
import HH41110 from './data/exams/hsk4-hanban-H41110.json' with { type: 'json' };
import HH41111 from './data/exams/hsk4-hanban-H41111.json' with { type: 'json' };
import HH41218 from './data/exams/hsk4-hanban-H41218.json' with { type: 'json' };
import AUDIO from './data/exams/audio-manifest.json' with { type: 'json' };

const WRITING = [W01, W02, W03, W04, W05, W06, W07, W08, W09, W10];
const LISTENING = [L01, L02, L03, L04, L05, L06, L07, L08, L09, L10];
// Each test: its reading section (hsk4-NN.json), listening section (hsk4-listening-NN.json) and writing
// section (hsk4-writing-NN.json).
const READING = [T01, T02, T03, T04, T05, T06, T07, T08, T09, T10];
const BOOK_TESTS = READING.map((t, i) => ({ ...t, source: 'book', listening: LISTENING[i].listening, writing: WRITING[i].writing }));
const HANBAN_TESTS = [HH41002, HH41003, HH41004, HH41005, HH41006, HH41007, HH41008, HH41009, HH41110, HH41111, HH41218];
// Tests 1-10 are the book's mock tests, 11 and up the official Hanban papers.
export const TESTS = [...BOOK_TESTS, ...HANBAN_TESTS];
export const testName = (t) => (t.source === 'hanban' ? `Hanban ${t.code}` : `Đề số ${t.test}`);
export const testByNo = (n) => TESTS.find((t) => t.test === Number(n));

export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
// The real exam: 45 listening questions (about 30 minutes, the audio sets the pace) and 40 reading
// questions in 40 minutes.
export const SECTIONS = ['listening', 'reading'];
// Writing is a third section: Q86-95 (put word groups in order) are graded here, Q96-100 (a sentence about
// a picture) cannot be, so the learner checks them against the book's sample.
export const WRITING_MINUTES = 25;
export const TOTALS = { listening: 45, reading: 40, writing: 10 };
export const EXAM_MINUTES = 40;
export const SECTION_NAME = { listening: 'Nghe', reading: 'Đọc', writing: 'Viết' };

// Mark key of question `no` of test `t` (marks are shared with the rest of the app).
export const examKey = (t, no) => `x:${t}:${no}`;

// Every question of the reading section, in order, as { no, part, key, kind, ... }: the part-1 blanks
// (kind "blank", with the set), the part-2 orders (kind "order") and the part-3 questions (kind
// "choice", with their passage). `answer` is a 0-based index, or the order string for "order".
export function questionsOf(test) {
  const r = test.reading;
  const out = [];
  for (const set of r.part1.sets) for (const item of set.items) out.push({ ...item, part: 1, kind: 'blank', set, section: 'reading' });
  for (const q of r.part2.questions) out.push({ ...q, part: 2, kind: 'order', section: 'reading' });
  for (const p of r.part3.passages) for (const q of p.questions) out.push({ ...q, part: 3, kind: 'choice', passage: p, section: 'reading' });
  return out;
}

// Every question of the listening section, in order: part 1 true/false (kind "tf", answer true or
// false) and parts 2-3 with four options (kind "choice", 0-based answer).
export function listeningOf(test) {
  const l = test.listening;
  const out = [];
  for (const q of l.part1.questions) out.push({ ...q, part: 1, kind: 'tf', section: 'listening' });
  for (const q of l.part2.questions) out.push({ ...q, part: 2, kind: 'choice', section: 'listening' });
  for (const q of l.part3.questions) out.push({ ...q, part: 3, kind: 'choice', section: 'listening' });
  return out;
}

// Every question of the writing section: Q86-95 (kind "sentence") then Q96-100 (kind "free").
export function writingOf(test) {
  const w = test.writing;
  return [
    ...w.part1.questions.map((q) => ({ ...q, part: 1, kind: 'sentence', section: 'writing' })),
    ...w.part2.questions.map((q) => ({ ...q, part: 2, kind: 'free', section: 'writing' })),
  ];
}

export const sectionQuestions = (test, section) => (section === 'listening' ? listeningOf(test) : section === 'writing' ? writingOf(test) : questionsOf(test));

// The exam room shows one screen at a time: a single question, or the questions that share a word bank
// (reading part 1) or a passage (reading part 3). Each screen is the list of its question numbers.
export function screensOf(test, section) {
  const out = [];
  for (const q of sectionQuestions(test, section)) {
    const group = q.set || q.passage;
    const last = out[out.length - 1];
    if (group && last && last.group === group) last.nos.push(q.no);
    else out.push({ group, nos: [q.no] });
  }
  return out.map((s) => s.nos);
}

// A typed sentence without spaces and punctuation, so that 你最好换一个密码 and "你最好 换一个密码。" match.
export const normalizeSentence = (s) => String(s || '').replace(/[\s\u3000，。？！、；：“”‘’（）《》…—·,.?!;:'"()-]/g, '');
// Number of Chinese characters in a text (the word count shown under a writing box).
export const hanCount = (s) => (String(s || '').match(/[\u4e00-\u9fff]/g) || []).length;

// Has the question an answer (an order counts once its three letters are in; a typed answer once it
// has any character)?
export function isAnswered(q, a) {
  if (q.kind === 'order') return (a || '').length === 3;
  if (q.kind === 'sentence' || q.kind === 'free') return normalizeSentence(a) !== '';
  return a !== undefined;
}

// Is `a` the right answer to `q`? Writing part 1 accepts any sentence the book lists; part 2 has no right
// answer a program can check, so it is never "right" here.
export function isRight(q, a) {
  if (q.kind === 'sentence') return q.answers.some((x) => normalizeSentence(x) === normalizeSentence(a)) && normalizeSentence(a) !== '';
  if (q.kind === 'free') return false;
  return a !== undefined && a === q.answer;
}

// The audio clips that play for question `no` of `test`: its own, and for the second question of a
// shared passage (Q37, 39, ...) the first question's clip (the passage) before it.
export const audioUrl = (file) => '/audio/exam/' + file;
export function clipsOf(test, q) {
  const own = AUDIO[test.test][q.no];
  const first = q.group && q.group[0] !== q.no ? AUDIO[test.test][q.group[0]] : null;
  return first ? [{ file: first.file, label: 'Đoạn nghe' }, { file: own.file, label: 'Câu hỏi' }] : [{ file: own.file, label: 'Nghe' }];
}
// Seconds of answering time that follow question `no` in the real exam (10 in part 1, 17 after).
export const gapOf = (test, no) => AUDIO[test.test][no].gap;

export const TOTAL = 40;

// answers: { [no]: index | order string | boolean } -> { score, total, byNo: { [no]: boolean } } for one
// section (reading unless told otherwise). A question left unanswered, or an order with fewer than three
// sentences, is wrong.
export function gradeTest(test, answers, section = 'reading') {
  const byNo = {};
  let score = 0;
  // writing part 2 cannot be graded: it is left out of both the score and the total
  const qs = sectionQuestions(test, section).filter((q) => q.kind !== 'free');
  for (const q of qs) {
    const ok = isRight(q, answers[q.no]);
    byNo[q.no] = ok;
    if (ok) score += 1;
  }
  return { score, total: qs.length, byNo };
}

// The three sentences of a part-2 question in the order given ("BCA" = B first, then C, then A).
export const orderedSentences = (q, order = q.answer) => [...order].map((l) => q.sentences['ABC'.indexOf(l)]);

// Add letter `k` (0-2) to the order typed so far, or take it out when it is already in; never more
// than three letters.
export function toggleLetter(order = '', k) {
  const l = 'ABC'[k];
  if (order.includes(l)) return order.replace(l, '');
  return order.length < 3 ? order + l : order;
}

// How many questions of a section have an answer.
export function answeredCount(test, answers, section = 'reading') {
  return sectionQuestions(test, section).filter((q) => isAnswered(q, answers[q.no])).length;
}

// Part-1 words already placed in the blanks of `set`, plus the example's word.
export function usedWords(set, answers) {
  const used = new Set([set.example.answer]);
  for (const it of set.items) if (answers[it.no] !== undefined) used.add(answers[it.no]);
  return used;
}

// Part-1 text with its blank replaced.
export const filledText = (text, word) => text.replace('___', word);

// Real-exam results are kept per test in localStorage: { [test]: { last: { listening, reading, at },
// best } } where best is the best listening + reading total (out of 85).
const RESULTS_KEY = 'hsk4_exam_results_v2';
export function loadResults() {
  try {
    return JSON.parse(localStorage.getItem(RESULTS_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
export function saveResult(test, scores) {
  const all = loadResults();
  const prev = all[test];
  const total = (scores.listening || 0) + (scores.reading || 0);
  all[test] = { last: { ...scores, at: Date.now() }, best: Math.max(total, prev ? prev.best : 0) };
  try {
    localStorage.setItem(RESULTS_KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable: the score is just not remembered */
  }
  return all[test];
}

// Every attempt (practice and real exam) is kept in localStorage as a list, newest last:
// { id, test, mode: 'study' | 'real', at (start), upd (last change), answers, selfMarks,
//   scores: { listening: { score, total }, reading, writing } }.
// A practice attempt is saved as you answer; a real one when you hand it in. Attempts made before this list
// existed are carried over from the old last/best record as `legacy` entries (scores only, no answers).
const ATTEMPTS_KEY = 'hsk4_exam_attempts_v1';
const MAX_ATTEMPTS = 300;
export const newAttemptId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function scoresOf(test, answers) {
  const out = {};
  for (const s of ['listening', 'reading', 'writing']) {
    const g = gradeTest(test, answers, s);
    out[s] = { score: g.score, total: g.total };
  }
  return out;
}

function legacyAttempts() {
  const out = [];
  for (const [no, r] of Object.entries(loadResults())) {
    if (!r || !r.last) continue;
    const mk = (id, at, scores, extra) => ({ id, test: Number(no), mode: 'real', at, upd: at, legacy: true, answers: {}, selfMarks: {}, scores, ...extra });
    const l = r.last;
    const sc = { listening: { score: l.listening, total: TOTALS.listening }, reading: { score: l.reading, total: TOTALS.reading } };
    if (l.writing !== undefined) sc.writing = { score: l.writing, total: TOTALS.writing };
    out.push(mk('old-' + no, l.at || 0, sc));
    // the best total is kept only when it came from an earlier attempt than the last one
    if (r.best > l.listening + l.reading) out.push(mk('old-best-' + no, 0, null, { bestTotal: r.best }));
  }
  return out;
}

function rawAttempts() {
  try {
    const raw = localStorage.getItem(ATTEMPTS_KEY);
    if (raw !== null) {
      const list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    }
    const migrated = legacyAttempts();
    if (migrated.length) localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(migrated));
    return migrated;
  } catch {
    return [];
  }
}

function writeAttempts(list) {
  try {
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(list.slice(-MAX_ATTEMPTS)));
  } catch {
    /* storage unavailable or full: the attempt is just not remembered */
  }
}

// A deleted attempt stays in the stored list as a tombstone ({ id, deleted: true, upd }) until the
// account sync has told the server, so that the deletion reaches the other devices.
export const loadAttempts = () => rawAttempts().filter((a) => !a.deleted);

// Listeners hear about every change: cb(fromServer). The account sync listens for local changes only.
const listeners = new Set();
export function subscribeAttempts(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
const notify = (fromServer) => listeners.forEach((cb) => cb(fromServer));

// Edit time of an attempt: always later than its previous one, so that a change is never mistaken for
// the version the server already has.
const nextUpd = (prev) => Math.max(Date.now(), prev ? prev.upd + 1 : 0);

export function saveAttempt(attempt) {
  const list = rawAttempts();
  const i = list.findIndex((a) => a.id === attempt.id);
  const next = { ...attempt, upd: nextUpd(list[i]) };
  if (i >= 0) list[i] = next;
  else list.push(next);
  writeAttempts(list);
  notify(false);
  return next;
}

export function deleteAttempt(id) {
  const list = rawAttempts();
  const i = list.findIndex((a) => a.id === id);
  if (i < 0) return;
  const { test, mode, at } = list[i];
  list[i] = { id, test, mode, at, deleted: true, upd: nextUpd(list[i]) };
  writeAttempts(list);
  notify(false);
}
export const getAttempt = (id) => loadAttempts().find((a) => a.id === id) || null;

// ---- account sync. SYNCED_KEY remembers the `upd` the server holds for each attempt, so only changed ones
// are sent. The server keeps { id, test, mode, at, upd, deleted, data: { answers, selfMarks, scores, ... } }.
const SYNCED_KEY = 'hsk4_exam_attempts_synced_v1';
function loadSynced() {
  try {
    return JSON.parse(localStorage.getItem(SYNCED_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
function writeSynced(m) {
  try {
    localStorage.setItem(SYNCED_KEY, JSON.stringify(m));
  } catch {
    /* the next sync just sends everything again */
  }
}
const toWire = ({ id, test, mode, at, upd, deleted, ...data }) => ({ id, test, mode, at: at || 0, upd, deleted: !!deleted, data: deleted ? {} : data });
const fromWire = ({ id, test, mode, at, upd, deleted, data }) => (deleted ? { id, test, mode, at, upd, deleted: true } : { id, test, mode, at, upd, ...data });

// The attempts the server does not have yet in their current state (at most `max`).
export function attemptsToPush(max = 100) {
  const synced = loadSynced();
  return rawAttempts().filter((a) => synced[a.id] !== a.upd).slice(0, max).map(toWire);
}

// Fold the server's attempts into the local list: the newer `upd` wins for each id.
export function mergeServerAttempts(server) {
  const list = rawAttempts();
  const synced = {};
  let changed = false;
  for (const w of server) {
    const s = fromWire(w);
    const i = list.findIndex((a) => a.id === s.id);
    if (i < 0) {
      list.push(s);
      changed = true;
    } else if (s.upd > list[i].upd) {
      list[i] = s;
      changed = true;
    }
    synced[s.id] = s.upd;
  }
  // forget the deletion marks the server has now taken over
  const keep = list.filter((a) => !(a.deleted && synced[a.id] === a.upd));
  if (keep.length !== list.length) changed = true;
  writeAttempts(keep);
  writeSynced({ ...loadSynced(), ...synced });
  if (changed) notify(true);
}

// On logout: do not leave this account's attempts on a shared browser.
export function clearAttempts() {
  try {
    localStorage.setItem(ATTEMPTS_KEY, '[]'); // not removed: an empty list keeps the old results from being carried over again
    localStorage.removeItem(SYNCED_KEY);
  } catch {
    /* nothing to clear */
  }
  notify(true);
}

// 0-100 section score the way HSK reports it (100 points per section).
export const scaled = (score, total = TOTAL) => Math.round((score / total) * 100);

export const mmss = (sec) => {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

// An attempt's score on the real exam's scale: each section out of 100, 300 in all, pass from 180. Writing
// counts Q86-95 (auto-graded) and the Q96-100 the learner marked "ok", out of 15. An attempt with no writing
// (older ones) passes at 120/200 for listening + reading.
export function score300(attempt) {
  const sc = attempt && attempt.scores;
  if (!sc || !sc.listening || !sc.reading) return null;
  const listening = scaled(sc.listening.score, TOTALS.listening);
  const reading = scaled(sc.reading.score, TOTALS.reading);
  const ok = Object.values(attempt.selfMarks || {}).filter((v) => v === 'ok').length;
  const writing = sc.writing ? scaled(sc.writing.score + ok, TOTALS.writing + 5) : null;
  const total = listening + reading + (writing ?? 0);
  return { total, listening, reading, writing, pass: writing === null ? listening + reading >= 120 : total >= 180 };
}

export const latestRealAttempt = (attempts) =>
  (attempts || []).filter((a) => a.mode === 'real').reduce((best, a) => (!best || a.at > best.at ? a : best), null);

// How the exam room shows a test: 'one' (a screen at a time) or 'all' (the whole section scrolls).
const DISPLAY_KEY = 'hsk4_exam_display';
export function loadExamDisplay() {
  try {
    return localStorage.getItem(DISPLAY_KEY) === 'all' ? 'all' : 'one';
  } catch {
    return 'one';
  }
}
export function saveExamDisplay(v) {
  try {
    localStorage.setItem(DISPLAY_KEY, v === 'all' ? 'all' : 'one');
  } catch {
    /* storage unavailable */
  }
}
