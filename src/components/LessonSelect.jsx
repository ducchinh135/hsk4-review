import { LESSON_ORDER, VOCAB } from '../lessons.js';

// A compact lesson picker with each lesson's known-word count.
export default function LessonSelect({ lesson, getMark, onSelect }) {
  return (
    <label className="lesson-select">
      <span className="sr-only">Chọn bài</span>
      <select value={lesson} onChange={(e) => onSelect(e.target.value)}>
        {LESSON_ORDER.map((l) => {
          const ws = VOCAB[l].words;
          const done = ws.filter((w) => getMark(w[0]) === 'k').length;
          return (
            <option key={l} value={l}>
              {VOCAB[l].title.split(" (")[0]} · {done}/{ws.length} ✓
            </option>
          );
        })}
      </select>
    </label>
  );
}
