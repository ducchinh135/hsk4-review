// Search text folding for words, grammar points and confusable pairs. No DOM or React.

// Lower case, no tone marks or Vietnamese accents, ü → u, đ → d, no spaces.
export const foldText = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/[\s'’]+/g, '');

// True when any of the texts contains the query, folded. An empty query matches everything.
export function matchesText(texts, query) {
  const q = foldText(query);
  return !q || texts.some((t) => t && foldText(t).includes(q));
}

// A word tuple [hanzi, pinyin, meaning, ...] against a search query.
export const matchesWord = (w, query) => matchesText([w[0], w[1], w[2]], query);
