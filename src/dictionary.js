// Search over the whole app (words, grammar points, confusable groups, example sentences) and the
// facts shown on a word's page. Pure functions over an index, so Node tests can use small data.
import { ALL_WORDS, VOCAB, LESSON_ORDER } from './lessons.js';
import { ALL_POINTS } from './grammar.js';
import { ALL_PAIRS, searchPairs } from './compare.js';
import { TESTS } from './exam.js';
import { foldText } from './search.js';

const HAN = /[一-鿿]/;
export const LIMITS = { words: 40, points: 20, pairs: 20, sentences: 30, exam: 10 };

const fill = (text, word) => String(text).replace('___', word || '');

// Every sentence of the old HSK 2.0 papers (reading and listening) as { zh, vi, test, no, section }: kept as
// examples only (the 2.0 tests are no longer offered, so there is no page to link to).
function examSentences(tests) {
  const out = [];
  const seen = new Set();
  const add = (zh, vi, test, no, section) => zh && !seen.has(test + '|' + zh) && seen.add(test + '|' + zh) && out.push({ zh, vi: vi || '', src: 'exam', test, no, section, link: null });
  for (const t of tests) {
    const r = t.reading;
    if (r) {
      for (const set of r.part1?.sets || []) for (const it of set.items || []) add(fill(it.text, set.words?.[it.answer]), it.vi, t.test, it.no, 'reading');
      for (const q of r.part2?.questions || []) add((q.sentences || []).join('，'), q.vi, t.test, q.no, 'reading');
      for (const p of r.part3?.passages || []) {
        // A passage is cut into its sentences so a hit shows the sentence, not the whole passage.
        const parts = String(p.text || '').match(/[^。！？!?]+[。！？!?]?/g) || [];
        const no = p.questions?.[0]?.no ?? p.range?.[0];
        for (const part of parts) add(part.trim(), parts.length === 1 ? p.vi : '', t.test, no, 'reading');
      }
    }
    const l = t.listening;
    if (l) {
      for (const part of [l.part1, l.part2, l.part3]) {
        for (const q of part?.questions || []) for (const line of q.script || []) if (line.who !== 'Q') add(line.text, '', t.test, q.no, 'listening');
      }
    }
  }
  return out;
}

// data: { words, lessons: { hanzi: lesson }, points, pairs, tests }
export function buildIndex({ words, lessons, points, pairs, tests }) {
  const byHanzi = new Map(words.map((w) => [w[0], w]));
  const sentences = [];
  for (const w of words) {
    const label = w[0];
    const list = [[w[3], w[4]], ...(w[6] || [])];
    for (const [zh, vi] of list) if (zh) sentences.push({ zh, vi: vi || '', py: '', src: 'vocab', label, link: '/word/' + encodeURIComponent(w[0]) });
  }
  for (const p of points) for (const [zh, py, vi] of p.examples || []) sentences.push({ zh, vi: vi || '', py: py || '', src: 'grammar', label: p.title, link: '/grammar#' + p.id });
  const exam = examSentences(tests);
  return {
    words,
    byHanzi,
    lessons,
    points,
    pairs,
    sentences: [...sentences, ...exam],
    exam,
    fold: new Map(words.map((w) => [w[0], [foldText(w[1]), foldText(w[2])]])),
  };
}

let defaultIndex = null;
// The index of the app's own data, built on first use.
export function getIndex() {
  if (!defaultIndex) {
    const lessons = {};
    for (const l of LESSON_ORDER) for (const w of VOCAB[l].words) if (!(w[0] in lessons)) lessons[w[0]] = l;
    defaultIndex = buildIndex({ words: ALL_WORDS, lessons, points: ALL_POINTS, pairs: ALL_PAIRS, tests: TESTS });
  }
  return defaultIndex;
}

// 0 = exact, 1 = starts with, 2 = contains, -1 = no match.
const rank = (field, q) => (field === q ? 0 : field.startsWith(q) ? 1 : field.includes(q) ? 2 : -1);

function searchWords(index, raw, q, han, limit) {
  const hits = [];
  index.words.forEach((w, i) => {
    let r;
    if (han) r = rank(w[0], raw);
    else {
      const [py, vi] = index.fold.get(w[0]);
      const a = rank(py, q);
      const b = rank(vi, q);
      r = a < 0 ? b : b < 0 ? a : Math.min(a, b);
    }
    if (r >= 0) hits.push([r, w[0].length, i, w]);
  });
  hits.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  return hits.slice(0, limit).map((h) => h[3]);
}

const matchesAny = (texts, q) => texts.some((t) => t && foldText(t).includes(q));

// Results for a query, grouped: { words, points, pairs, sentences, total }. A blank query finds nothing.
export function searchAll(index, query, { limit } = {}) {
  let raw = String(query ?? '').trim();
  const empty = { words: [], points: [], pairs: [], sentences: [], total: 0 };
  if (!/[\p{L}\p{N}]/u.test(raw)) return empty;
  const han = HAN.test(raw);
  if (han) raw = raw.replace(/\s+/g, '');
  const q = foldText(raw);
  if (!q) return empty;
  const max = (k) => limit ?? LIMITS[k];
  const words = searchWords(index, raw, q, han, max('words'));
  const points = index.points
    .filter((p) => (han ? [p.title, p.pattern].some((t) => t?.includes(raw)) : matchesAny([p.title, p.pattern, p.meaning], q)))
    .slice(0, max('points'));
  const pairs = searchPairs(raw, index.pairs).slice(0, max('pairs'));
  let sentences = [];
  if (han || q.length >= 2) {
    sentences = index.sentences
      .filter((s) => (han ? s.zh.includes(raw) : matchesAny([s.vi, s.py], q)))
      .slice(0, max('sentences'));
  }
  return { words, points, pairs, sentences, total: words.length + points.length + pairs.length + sentences.length };
}

// What a word's page shows: the word (null when it is not in the HSK4 data), its lesson, the groups
// and grammar points that mention it and up to 10 exam sentences with it.
export function wordInfo(index, hanzi) {
  const h = String(hanzi ?? '').trim();
  const none = { word: null, lesson: null, pairs: [], points: [], exam: [] };
  if (!h) return none;
  const word = index.byHanzi.get(h) || null;
  return {
    word,
    lesson: word ? index.lessons[h] || null : null,
    pairs: index.pairs.filter((p) => p.words.some(([hz]) => hz === h)),
    points: index.points
      .filter((p) => p.title?.includes(h) || p.pattern?.includes(h) || (p.examples || []).some(([zh]) => zh.includes(h)))
      .slice(0, 6),
    exam: index.exam.filter((s) => s.zh.includes(h)).slice(0, LIMITS.exam),
  };
}
