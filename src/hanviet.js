// Hán-Việt readings of the words (with no React, so Node tests can use it), and the characters of a word
// whose strokes can be drawn. HANVIET is { [hanzi]: 'KINH TẾ' }, built into src/data/hanviet.json.
import HANVIET from './data/hanviet.json' with { type: 'json' };

const HAN = /[㐀-鿿]/g;

// The Chinese characters of a word, each once, in order (punctuation and latin letters left out).
export const strokeChars = (word) => [...new Set(String(word || '').match(HAN) || [])];

// The Hán-Việt reading of a word, in capitals ('' when there is none).
export const hanViet = (hanzi) => (HANVIET[hanzi] || '').toUpperCase();
