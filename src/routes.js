// URL -> page mapping with no DOM or React, so Node tests can use it.
import { partById } from './listening.js';
import { partById as readingPartById } from './reading.js';
import { QUIZ_TYPES } from './quiz.js';
import { testByNo } from './exam.js';
import { test3ByNo } from './exam3.js';

// Top-level sections shown in the sidebar. Add an entry here (and its pages below) for a new one.
export const SECTIONS = [
  { id: 'dashboard', path: '/dashboard', icon: 'home', label: 'Tổng quan', group: null },
  { id: 'vocab', path: '/vocab/review', icon: 'vocab', label: 'Từ vựng', group: 'Học' },
  { id: 'grammar', path: '/grammar', icon: 'grammar', label: 'Ngữ pháp', group: 'Học' },
  { id: 'compare', path: '/compare', icon: 'compare', label: 'Từ dễ nhầm', group: 'Học' },
  { id: 'listening', path: '/listening/p1', icon: 'listening', label: 'Nghe hiểu', group: 'Kỹ năng' },
  { id: 'reading', path: '/reading/p1', icon: 'reading', label: 'Đọc hiểu', group: 'Kỹ năng' },
  { id: 'speaking', path: '/speaking', icon: 'speaking', label: 'Nói & Viết', group: 'Kỹ năng' },
  { id: 'exam', path: '/exam', icon: 'exam', label: 'Luyện đề', group: 'Thi' },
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
  { id: 'exam', path: '/exam', icon: 'exam', label: 'Phòng thi' },
  { id: 'mistakes', path: '/mistakes', icon: 'mistakes', label: 'Sổ lỗi' },
  { id: 'me', icon: 'user', label: 'Tôi' },
];
// Sections listed in the "Học" sheet.
export const LEARN_SECTIONS = ['vocab', 'grammar', 'compare', 'listening', 'reading', 'speaking', 'games'];

export const bottomTabOf = (page) => (page === 'dashboard' ? 'dashboard' : page.startsWith('mistakes') ? 'mistakes' : page.startsWith('exam') ? 'exam' : SINGLE.includes(page) ? 'me' : 'learn');
// Full-screen or timed pages where a tap on the bar would ruin the run.
export const showsBottomNav = (page) => page !== 'game-meteor' && page !== 'exam-real';
// The real exam room takes the whole screen: no sidebar or top bar to tap out of a timed run.
export const showsShell = (page) => page !== 'exam-real';
// Pages worth offering as "Tiếp tục" on the dashboard.
export const isResumable = (page) => page !== 'dashboard' && !SINGLE.includes(page) && page !== 'search' && page !== 'word';

// Tabs inside the vocabulary section.
export const PAGES = [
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
  exam: 'Luyện đề',
  'exam-study': 'Ôn tập đề',
  'exam-real': 'Thi thật',
  exam3: 'Luyện đề 3.0',
  'exam3-run': 'Đề HSK 3.0',
  'exam-history': 'Lịch sử làm bài',
  'exam-review': 'Xem lại bài làm',
  games: 'Game phản xạ',
  'game-type': 'Gõ từ',
  'game-meteor': 'Bắn thiên thạch',
};

export const sectionOf = (page) =>
  page === 'dashboard' || page === 'speaking' || SINGLE.includes(page) ? page : page === 'search' || page === 'word' ? 'search' : page.startsWith('mistakes') ? 'mistakes' : page.startsWith('game') ? 'games' : page.startsWith('exam') ? 'exam' : page.startsWith('reading') ? 'reading' : page.startsWith('listening') ? 'listening' : page.startsWith('compare') ? 'compare' : page.startsWith('grammar') ? 'grammar' : 'vocab';

const EXERCISE_TYPES = QUIZ_TYPES.map(([t]) => t);
const SIMPLE = ['words', 'review'];

function matchVocab(parts) {
  const [a, b, ...rest] = parts;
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

// /exam/history (every attempt), /exam/review/<id> (one attempt looked at again),
// /exam (the list of tests), /exam/<n>/study (practice mode) and /exam/<n>/real (the real-exam mode); an
// unknown test number or mode lands on the list.
function matchExam(parts) {
  const [n, mode, ...rest] = parts;
  if (n === 'history' && !mode) return { page: 'exam-history', params: {}, path: '/exam/history' };
  if (n === 'review' && mode && /^[a-z0-9-]+$/i.test(mode) && !rest.length) return { page: 'exam-review', params: { id: mode }, path: `/exam/review/${mode}` };
  if (n && /^\d+$/.test(n) && testByNo(n) && (mode === 'study' || mode === 'real') && !rest.length) {
    return { page: 'exam-' + mode, params: { test: Number(n) }, path: `/exam/${Number(n)}/${mode}` };
  }
  return { page: 'exam', params: {}, path: '/exam' };
}

// /exam3 (the ten HSK 3.0 tests) and /exam3/<n> (one test); an unknown number lands on the list.
function matchExam3(parts) {
  const [n, ...rest] = parts;
  if (n && /^\d+$/.test(n) && test3ByNo(n) && !rest.length) return { page: 'exam3-run', params: { test: Number(n) }, path: `/exam3/${Number(n)}` };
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
  if (parts[0] === 'exam') return matchExam(parts.slice(1));
  if (parts[0] === 'exam3') return matchExam3(parts.slice(1));
  if (parts[0] === 'games') return matchGames(parts.slice(1));
  if (parts[0] === 'compare') return matchCompare(parts.slice(1));
  if (parts[0] === 'grammar') return matchGrammar(parts.slice(1));
  return matchVocab(parts[0] === 'vocab' ? parts.slice(1) : parts);
}
