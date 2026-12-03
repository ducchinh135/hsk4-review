import { LESSON_ORDER, VOCAB } from '../lessons.js';

// Known words of each lesson, the default count shown beside a lesson.
const wordProgress = (getMark) => (l) => {
  const ws = VOCAB[l].words;
  return { done: ws.filter((w) => getMark(w[0]) === 'k').length, total: ws.length };
};

// A compact lesson picker. `progress(lesson) -> { done, total }` overrides what it counts.
export default function LessonSelect({ lesson, getMark, onSelect, progress }) {
  const count = progress || wordProgress(getMark);
  return (
    <label className="lesson-select">
      <span className="sr-only">Chọn bài</span>
      <select value={lesson} onChange={(e) => onSelect(e.target.value)}>
        {LESSON_ORDER.map((l) => {
          const { done, total } = count(l);
          return (
            <option key={l} value={l}>
              {VOCAB[l].title.split(" (")[0]} · {total ? `${done}/${total} ✓` : '—'}
            </option>
          );
        })}
      </select>
    </label>
  );
}
