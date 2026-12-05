// URL -> page mapping with no DOM or React, so Node tests can use it.
import { partById } from './listening.js';
import { partById as readingPartById } from './reading.js';
import { QUIZ_TYPES } from './quiz.js';
import { test3ByNo } from './exam3.js';
import { LESSON_ORDER } from './lessons.js';

// Top-level sections shown in the sidebar. Add an entry here (and its pages below) for a new one.
export const SECTIONS = [
  { id: 'dashboard', path: '/dashboard', icon: 'home', label: 'Tổng quan', group: null },
  { id: 'vocab', path: '/vocab', icon: 'vocab', label: 'Từ vựng', group: 'Học' },
  { id: 'grammar', path: '/grammar', icon: 'grammar', label: 'Ngữ pháp', group: 'Học' },
  { id: 'compare', path: '/compare', icon: 'compare', label: 'Từ dễ nhầm', group: 'Học' },
  { id: 'listening', path: '/listening/p1', icon: 'listening', label: 'Nghe hiểu', group: 'Kỹ năng' },
  { id: 'reading', path: '/reading/p1', icon: 'reading', label: 'Đọc hiểu', group: 'Kỹ năng' },
  { id: 'speaking', path: '/speaking', icon: 'speaking', label: 'Nói & Viết', group: 'Kỹ năng' },
  { id: 'exam', path: '/exam3', icon: 'exam', label: 'Thi thử', group: 'Thi' },
  { id: 'mistakes', path: '/mistakes', icon: 'mistakes', label: 'Sổ lỗi sai', group: 'Thi' },
  { id: 'games', path: '/games', icon: 'games', label: 'Game phản xạ', group: 'Khác' },
  { id: 'tree', path: '/tree', icon: 'tree', label: 'Cây chữ Hán', group: 'Tôi' },
  { id: 'badges', path: '/badges', icon: 'badges', label: 'Huy hiệu', group: 'Tôi' },
  { id: 'settings', path: '/settings', icon: 'settings', label: 'Cài đặt', group: 'Tôi' },
];

// Sidebar group headings, in order (the dashboard has none and sits on top).
export const SECTION_GROUPS = ['Học', 'Kỹ năng', 'Thi', 'Khác', 'Tôi'];
// Pages that are a whole section on their own (no sub-pages).
const SINGLE = ['tree', 'badges', 'settings'];

// The phone bottom bar. `learn` and `me` open a sheet instead of a page ("Sổ lỗi" comes with Part 3).
export const BOTTOM_TABS = [
  { id: 'dashboard', path: '/dashboard', icon: 'home', label: 'Tổng quan' },
  { id: 'learn', icon: 'vocab', label: 'Học' },
  { id: 'exam', path: '/exam3', icon: 'exam', label: 'Thi thử' },
  { id: 'mistakes', path: '/mistakes', icon: 'mistakes', label: 'Sổ lỗi' },
  { id: 'me', icon: 'user', label: 'Tôi' },
];
// Sections listed in the "Học" sheet.
export const LEARN_SECTIONS = ['vocab', 'grammar', 'compare', 'listening', 'reading', 'speaking', 'games'];

export const bottomTabOf = (page) => (page === 'dashboard' ? 'dashboard' : page.startsWith('mistakes') ? 'mistakes' : page.startsWith('exam') ? 'exam' : SINGLE.includes(page) ? 'me' : 'learn');
// Full-screen or timed pages where a tap on the bar would ruin the run.
export const showsBottomNav = (page) => page !== 'game-meteor' && page !== 'exam3-run';
// The exam room takes the whole screen, with its own bar: no sidebar or top bar to tap out of a run.
export const showsShell = (page) => page !== 'exam3-run';
// Pages worth offering as "Tiếp tục" on the dashboard.
export const isResumable = (page) => page !== 'dashboard' && !SINGLE.includes(page) && page !== 'search' && page !== 'word';

// Tabs inside the vocabulary section.
export const PAGES = [
  { page: 'vocab-lessons', path: '/vocab', icon: 'menu', label: 'Bài học' },
  { page: 'words', path: '/vocab/words', icon: 'vocab', label: 'Từ vựng' },
  { page: 'review', path: '/vocab/review', icon: 'flashcards', label: 'Ôn tập' },
  { page: 'practice', path: '/vocab/practice', icon: 'pencil', label: 'Thực hành' },
];

// Tabs inside the grammar section.
export const GRAMMAR_PAGES = [
  { page: 'grammar', path: '/grammar', icon: 'grammar', label: 'Lý thuyết' },
  { page: 'grammar-practice', path: '/grammar/practice', icon: 'pencil', label: 'Luyện tập' },
];

// Tabs inside the confusable-words section.
export const COMPARE_PAGES = [
  { page: 'compare', path: '/compare', icon: 'compare', label: 'So sánh' },
  { page: 'compare-practice', path: '/compare/practice', icon: 'pencil', label: 'Luyện tập' },
];

export const PAGE_TITLES = {
  dashboard: 'Tổng quan',
  mistakes: 'Sổ lỗi sai',
  'mistakes-vocab': 'Ôn từ cần ôn',
  search: 'Tra từ',
  word: 'Từ vựng',
  tree: 'Cây chữ Hán',
  badges: 'Huy hiệu',
  settings: 'Cài đặt',
  'vocab-lessons': 'Bài học từ vựng',
  'vocab-lesson': 'Bài học',
  words: 'Từ vựng',
  review: 'Ôn tập',
  practice: 'Thực hành',
  exercise: 'Thực hành',
  grammar: 'Ngữ pháp',
  'grammar-practice': 'Luyện tập ngữ pháp',
  'grammar-review': 'Ôn ngữ pháp',
  compare: 'Từ dễ nhầm',
  'compare-practice': 'Luyện tập từ dễ nhầm',
  'compare-review': 'Ôn từ dễ nhầm',
  'listening-hub': 'Nghe hiểu',
  'listening-tips': 'Mẹo nghe hiểu',
  'listening-practice': 'Luyện nghe',
  'listening-review': 'Ôn câu nghe sai',
  'reading-hub': 'Đọc hiểu',
  'reading-tips': 'Mẹo đọc hiểu',
  'reading-practice': 'Luyện đọc',
  'reading-review': 'Ôn câu đọc sai',
  speaking: 'Nói & Viết',
  exam3: 'Thi thử HSK 4',
  'exam3-test': 'Đề thi thử',
  'exam3-run': 'Phòng thi',
  games: 'Game phản xạ',
  'game-type': 'Gõ từ',
  'game-meteor': 'Bắn thiên thạch',
};

export const sectionOf = (page) =>
  page === 'dashboard' || page === 'speaking' || SINGLE.includes(page) ? page : page === 'search' || page === 'word' ? 'search' : page.startsWith('mistakes') ? 'mistakes' : page.startsWith('game') ? 'games' : page.startsWith('exam') ? 'exam' : page.startsWith('reading') ? 'reading' : page.startsWith('listening') ? 'listening' : page.startsWith('compare') ? 'compare' : page.startsWith('grammar') ? 'grammar' : 'vocab';

const EXERCISE_TYPES = QUIZ_TYPES.map(([t]) => t);
const SIMPLE = ['words', 'review'];

// /vocab is the list of lessons, /vocab/L3 one lesson (its flashcards, study modes and words).
function matchVocab(parts, inVocab) {
  const [a, b, ...rest] = parts;
  if (inVocab && !a) return { page: 'vocab-lessons', params: {}, path: '/vocab' };
  if (inVocab && LESSON_ORDER.includes(a) && !b) return { page: 'vocab-lesson', params: { lesson: a }, path: '/vocab/' + a };
  if (a === 'practice') {
    if (b && !rest.length && EXERCISE_TYPES.includes(b)) return { page: 'exercise', params: { type: b }, path: `/vocab/practice/${b}` };
    return { page: 'practice', params: {}, path: '/vocab/practice' };
  }
  if (SIMPLE.includes(a) && !b) return { page: a, params: {}, path: '/vocab/' + a };
  return { page: 'review', params: {}, path: '/vocab/review' };
}

function matchGrammar(parts) {
  const [a, ...rest] = parts;
  if (!rest.length && a === 'practice') return { page: 'grammar-practice', params: {}, path: '/grammar/practice' };
  if (!rest.length && a === 'review') return { page: 'grammar-review', params: {}, path: '/grammar/review' };
  return { page: 'grammar', params: {}, path: '/grammar' };
}

function matchCompare(parts) {
  const [a, ...rest] = parts;
  if (!rest.length && a === 'practice') return { page: 'compare-practice', params: {}, path: '/compare/practice' };
  if (!rest.length && a === 'review') return { page: 'compare-review', params: {}, path: '/compare/review' };
  return { page: 'compare', params: {}, path: '/compare' };
}

// HSK 2.0 is no longer examined: every old /exam address (list, /exam/<n>/study|real, history, review) lands on
// the HSK 3.0 list.
const matchExam = () => ({ page: 'exam3', params: {}, path: '/exam3' });

// /exam3 (the ten HSK 3.0 tests), /exam3/<n> (one test: choose a section, see its attempts) and
// /exam3/<n>/<part> (the exam room for the whole test or one section); anything unknown lands on the list.
export const EXAM3_PARTS = ['full', 'listening', 'reading', 'writing'];
function matchExam3(parts) {
  const [n, part, ...rest] = parts;
  if (n && /^\d+$/.test(n) && test3ByNo(n) && !rest.length) {
    if (!part) return { page: 'exam3-test', params: { test: Number(n) }, path: `/exam3/${Number(n)}` };
    if (EXAM3_PARTS.includes(part)) return { page: 'exam3-run', params: { test: Number(n), part }, path: `/exam3/${Number(n)}/${part}` };
  }
  return { page: 'exam3', params: {}, path: '/exam3' };
}

function matchGames(parts) {
  const [a, b, ...rest] = parts;
  if (a === 'type' && (b === 'meaning' || b === 'pinyin') && !rest.length) return { page: 'game-type', params: { mode: b }, path: '/games/type/' + b };
  if (a === 'meteor' && !b) return { page: 'game-meteor', params: {}, path: '/games/meteor' };
  return { page: 'games', params: {}, path: '/games' };
}

// /<section>/<part>[/tips | /review | /practice/<type>] for the listening and reading sections, whose
// parts come from their data; anything else lands on the Part 1 hub.
function matchParts(section, findPart, parts) {
  const hub = { page: section + '-hub', params: { part: 'p1' }, path: `/${section}/p1` };
  const [id, a, b, ...rest] = parts;
  const part = id && findPart(id);
  if (!part || rest.length) return hub;
  const base = `/${section}/` + part.id;
  if (!a && !b) return { page: section + '-hub', params: { part: part.id }, path: base };
  if (a === 'tips' && !b) return { page: section + '-tips', params: { part: part.id }, path: base + '/tips' };
  if (a === 'review' && !b) return { page: section + '-review', params: { part: part.id }, path: base + '/review' };
  if (a === 'practice' && b && (b === 'mix' || part.types.some((t) => t.id === b))) {
    return { page: section + '-practice', params: { part: part.id, type: b }, path: base + '/practice/' + b };
  }
  return hub;
}

// Returns the page to render and the canonical path for it (the router replaces the URL with
// `path` when they differ, so unknown URLs end up on a real page). The pre-sidebar URLs
// (/words, /review, /practice/...) still work: they resolve to their /vocab/... page.
export function matchRoute(pathname) {
  const parts = String(pathname).split('/').filter(Boolean);
  if (!parts.length || parts[0] === 'dashboard') return { page: 'dashboard', params: {}, path: '/dashboard' };
  if (parts[0] === 'search') return { page: 'search', params: {}, path: '/search' };
  if (parts[0] === 'word') {
    let hanzi = '';
    try {
      hanzi = decodeURIComponent(parts[1] || '');
    } catch {
      hanzi = '';
    }
    if (hanzi && parts.length === 2) return { page: 'word', params: { hanzi }, path: '/word/' + encodeURIComponent(hanzi) };
    return { page: 'search', params: {}, path: '/search' };
  }
  if (parts[0] === 'mistakes') return parts[1] === 'vocab' && !parts[2] ? { page: 'mistakes-vocab', params: {}, path: '/mistakes/vocab' } : { page: 'mistakes', params: {}, path: '/mistakes' };
  if (parts[0] === 'speaking') return { page: 'speaking', params: {}, path: '/speaking' };
  if (SINGLE.includes(parts[0])) return { page: parts[0], params: {}, path: '/' + parts[0] };
  if (parts[0] === 'listening') return matchParts('listening', partById, parts.slice(1));
  if (parts[0] === 'reading') return matchParts('reading', readingPartById, parts.slice(1));
  if (parts[0] === 'exam') return matchExam();
  if (parts[0] === 'exam3') return matchExam3(parts.slice(1));
  if (parts[0] === 'games') return matchGames(parts.slice(1));
  if (parts[0] === 'compare') return matchCompare(parts.slice(1));
  if (parts[0] === 'grammar') return matchGrammar(parts.slice(1));
  return parts[0] === 'vocab' ? matchVocab(parts.slice(1), true) : matchVocab(parts, false);
}
