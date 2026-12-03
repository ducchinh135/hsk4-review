// A flashcard session: a short run of cards graded "again" / "hard" / "good". No DOM or React.
import { shuffle } from './random.js';

export const SESSION_SIZE = 20;
export const SOURCES = [
  ['due', 'Cần ôn + mới'],
  ['review', 'Chỉ cần ôn'],
  ['all', 'Cả bài, xáo trộn'],
];
// The mark each grade leaves on the word.
export const GRADE_MARK = { again: 'r', hard: 'r', good: 'k' };

// The cards for a new session from a lesson's words. An empty source falls back to the whole lesson.
export function pickSessionWords(words, getMark, source = 'due', size = SESSION_SIZE, mix = shuffle) {
  const wanted = (w) => {
    const m = getMark(w[0]);
    return source === 'all' || (source === 'review' ? m === 'r' : m !== 'k');
  };
  const list = words.filter(wanted);
  return mix(list.length ? list : words).slice(0, size);
}

export const startSession = (cards) => ({ queue: cards, pos: 0, total: cards.length, again: [], tally: { again: 0, hard: 0, good: 0 } });

// Grade the current card. "again" puts it back at the end of the session, once per card.
export function gradeCard(s, grade) {
  const card = s.queue[s.pos];
  const repeat = grade === 'again' && !s.again.includes(card[0]);
  return {
    ...s,
    queue: repeat ? [...s.queue, card] : s.queue,
    pos: s.pos + 1,
    again: repeat ? [...s.again, card[0]] : s.again,
    tally: { ...s.tally, [grade]: s.tally[grade] + 1 },
  };
}

export const isDone = (s) => s.pos >= s.queue.length;
