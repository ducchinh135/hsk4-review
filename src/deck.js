// Flashcard faces, with no React so Node tests can use it. A word is [hanzi, pinyin, meaning, example zh, example vi].

// What each side of a card shows. dir: which language is on the front ('zh' | 'vi');
// show: the word itself or its example sentence ('word' | 'example'; a word with no example falls back to itself).
// A side is { big, small, han } (han: the big text is Chinese).
export function cardSides(w, dir, show) {
  const example = show === 'example' && !!w[3] && !!w[4];
  const word = `${w[0]} · ${w[1]} · ${w[2]}`;
  const zh = example ? { big: w[3], small: '', han: true } : { big: w[0], small: '', han: true };
  const vi = example ? { big: w[4], small: '', han: false } : { big: w[2], small: '', han: false };
  if (dir === 'zh') return { front: zh, back: { ...vi, small: example ? word : `${w[0]} · ${w[1]}` }, example };
  return { front: vi, back: { ...zh, small: example ? word : w[1] }, example };
}
