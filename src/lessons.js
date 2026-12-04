import RAW_VOCAB from './data/vocab.json' with { type: 'json' };
import PRACTICE from './data/practice.json' with { type: 'json' };
import RAW_V3 from './data/vocab-v3.json' with { type: 'json' };

// Each word is [hanzi, pinyin, meaning, example (zh), example (vi), phrases, extraSentences].
export const VOCAB = Object.fromEntries(
  Object.entries(RAW_VOCAB).map(([lesson, data]) => [
    lesson,
    {
      ...data,
      words: [...data.words, ...(RAW_V3[lesson] || []).filter((r) => !data.words.some((w) => w[0] === r[0]))].map((w) => {
        const ext = PRACTICE[lesson]?.[w[0]];
        return ext ? [w[0], w[1], w[2], w[3], w[4], ext.phrases || [], ext.sentences || []] : w;
      }),
    },
  ])
);

// The HSK 3.0 words (升级指南) added at the end of their lesson; the same rows as above, flagged by hanzi.
export const V3_HANZI = new Set(Object.values(RAW_V3).flatMap((rows) => rows.map((r) => r[0])));
export const isV3 = (hanzi) => V3_HANZI.has(hanzi);

export const LESSON_ORDER = Object.keys(VOCAB);
export const LESSON_LABELS = Object.fromEntries(LESSON_ORDER.map((l) => [l, 'Bài ' + l.slice(1)]));

// Every word once, in lesson order.
const seen = new Set();
export const ALL_WORDS = LESSON_ORDER.flatMap((l) => VOCAB[l].words).filter((w) => !seen.has(w[0]) && seen.add(w[0]));
export const ALL_HANZI = ALL_WORDS.map((w) => w[0]);
export const WORD_BY_HANZI = Object.fromEntries(ALL_WORDS.map((w) => [w[0], w]));

export { range, shuffle } from './random.js';
