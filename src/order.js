// "Nghe ghép câu": a sentence cut into tiles the learner puts back in order. No React, so Node tests can use it.

export const MIN_TILES = 3;
export const MAX_TILES = 7;
const MAX_CHARS = 40;
// little words that read as part of the word before them
const PARTICLES = new Set(['的', '了', '着', '过', '得', '地', '吗', '呢', '吧', '啊', '们']);
const END_PUNCT = /[。！？!?…．.]+$/;

// Words of a sentence: Intl.Segmenter where there is one, else one character each. Punctuation stays on the word before.
function words(text) {
  const Seg = typeof Intl !== 'undefined' && Intl.Segmenter;
  const parts = Seg
    ? [...new Seg('zh', { granularity: 'word' }).segment(text)].map((s) => ({ t: s.segment, w: s.isWordLike }))
    : [...text].map((c) => ({ t: c, w: /[㐀-鿿\w]/.test(c) }));
  const out = [];
  for (const { t, w } of parts) {
    if (!t.trim()) continue;
    if (!w && out.length) out[out.length - 1] += t;
    else out.push(t);
  }
  return out;
}

// The tiles of a sentence, in order (its final 。？！ left out), or null when it makes no good question:
// too long, a dialogue, or fewer than MIN_TILES pieces. Particles join the word before; then the shortest neighbours
// are joined until there are at most MAX_TILES.
export function orderTiles(sentence) {
  const text = String(sentence || '').trim().replace(END_PUNCT, '');
  // a dialogue ("A：… B：…") or a sentence with spaces does not make a single sentence to rebuild
  if (!text || [...text].length > MAX_CHARS || /\s|[A-Za-z][：:]/.test(text)) return null;
  const tiles = [];
  for (const w of words(text)) {
    if (tiles.length && PARTICLES.has(w.replace(/[，、,；;：:]$/, ''))) tiles[tiles.length - 1] += w;
    else tiles.push(w);
  }
  while (tiles.length > MAX_TILES) {
    let best = 0;
    for (let i = 1; i < tiles.length - 1; i++) if (tiles[i].length + tiles[i + 1].length < tiles[best].length + tiles[best + 1].length) best = i;
    tiles.splice(best, 2, tiles[best] + tiles[best + 1]);
  }
  return tiles.length >= MIN_TILES ? tiles : null;
}

// The final 。？！ of a sentence ('' when none), shown after the tiles.
export const orderEnd = (sentence) => (String(sentence || '').trim().match(END_PUNCT) || [''])[0];

// Indexes of the tiles in a shuffled order that is never the sentence's own order.
export function shuffledOrder(tiles, rng = Math.random) {
  const idx = tiles.map((_, i) => i);
  for (let k = 0; k < 10; k++) {
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    if (idx.map((i) => tiles[i]).join('') !== tiles.join('')) return idx;
  }
  return idx.slice(1).concat(idx[0]); // rotate: differs from the sentence since the tiles are not all the same
}

// Grade a placed order (tile indexes): right when the text reads as the sentence (two tiles with the same text
// may be swapped); each placed tile is right when its text sits where the sentence has it.
export function gradeOrder(tiles, placed) {
  const want = tiles.join('');
  let at = 0;
  const each = placed.map((i) => {
    const t = tiles[i];
    const ok = want.slice(at, at + t.length) === t;
    at += t.length;
    return ok;
  });
  return { ok: placed.length === tiles.length && placed.map((i) => tiles[i]).join('') === want, each };
}
