// Numbers for the Tổng quan page, from the marks and exam attempts only (no React, unit-tested).
import { TESTS } from './exam.js';
import { TESTS3, latestReal3 } from './exam3.js';
import { ALL_HANZI, ALL_WORDS } from './lessons.js';
import { store } from './store.js';

const HANZI = new Set(ALL_HANZI);
const PREFIX = { 'g:': 'grammar', 'c:': 'compare', 'l:': 'listening', 'r:': 'reading', 'x:': 'exam', 'y:': 'exam' };

// all: { key: { s } } as kept by useMarks.
export function markSummary(all) {
  const out = { known: 0, wordReview: 0, grammar: 0, compare: 0, listening: 0, reading: 0, exam: 0 };
  for (const [key, v] of Object.entries(all || {})) {
    const s = v && v.s;
    if (!key.includes(':')) {
      if (!HANZI.has(key)) continue;
      if (s === 'k') out.known++;
      else if (s === 'r') out.wordReview++;
    } else if (s === 'r') {
      const kind = PREFIX[key.slice(0, 2)];
      if (kind) out[kind]++;
    }
  }
  return out;
}

// One word per day, chosen among the words not marked known (all of them once every word is known).
export function wordOfDay(day, getMark, words = ALL_WORDS) {
  const pool = words.filter((w) => getMark(w[0]) !== 'k');
  const list = pool.length ? pool : words;
  return list[((day % list.length) + list.length) % list.length];
}

const LAST_KEY = 'hsk4_last_page';
// The storage is looked up inside the try: reading `localStorage` itself throws when site data is blocked.
export function loadLastPage(storage) {
  try {
    storage ??= store;
    const v = JSON.parse(storage.getItem(LAST_KEY));
    return v && typeof v.path === 'string' && typeof v.title === 'string' ? { path: v.path, title: v.title } : null;
  } catch {
    return null;
  }
}
export function saveLastPage({ path, title }, storage) {
  try {
    storage ??= store;
    storage.setItem(LAST_KEY, JSON.stringify({ path, title }));
  } catch {
    /* storage unavailable: the dashboard just offers Bài 1 */
  }
}

// One short progress line per section, in sidebar order.
export function sectionProgress(all, attempts) {
  const m = markSummary(all);
  const tested = new Set((attempts || []).filter((a) => a.mode === 'real').map((a) => a.test)).size;
  return [
    { id: 'vocab', line: `${m.known}/${ALL_HANZI.length} từ đã thuộc` },
    { id: 'grammar', line: `${m.grammar} điểm cần ôn` },
    { id: 'compare', line: `${m.compare} nhóm cần ôn` },
    { id: 'listening', line: `${m.listening} câu cần ôn` },
    { id: 'reading', line: `${m.reading} câu cần ôn` },
    { id: 'exam', line: `${tested}/${TESTS.length} đề 2.0 · ${latestReal3().tested}/${TESTS3.length} đề 3.0 đã thi thật` },
    { id: 'games', line: 'Luyện nhớ từ từ nghĩa' },
  ];
}
