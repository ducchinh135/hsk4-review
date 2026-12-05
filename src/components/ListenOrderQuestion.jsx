import { useEffect, useState } from 'react';
import { gradeOrder, orderEnd } from '../order.js';
import Icon from './Icon.jsx';
import { sheetOpen } from './Sheet.jsx';

const SLOW = 0.55;

// "Nghe ghép câu": the sentence is read aloud; the learner taps its shuffled tiles in the order heard, then checks.
// A placed tile goes back to the pool when tapped; Backspace takes off the last one, Enter checks, 0 gives up.
// Without speech the Vietnamese meaning is the prompt. Remount (via `key`) per question.
export default function ListenOrderQuestion({ q, answered, onAnswer, speech }) {
  const [placed, setPlaced] = useState([]);
  const [hint, setHint] = useState(!speech.supported);
  const say = (rate) => speech.speak(q.sentence, 'order', rate ? { rate } : undefined);

  useEffect(() => {
    if (speech.supported) say();
    // read once when the question appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const full = placed.length === q.tiles.length;
  const check = () => {
    if (!full || answered) return;
    const g = gradeOrder(q.tiles, placed);
    onAnswer(placed.map((i) => q.tiles[i]).join(''), g.ok, g.each);
  };
  const put = (i) => !answered && setPlaced((p) => (p.includes(i) ? p : [...p, i]));
  const take = (i) => !answered && setPlaced((p) => p.filter((x) => x !== i));

  useEffect(() => {
    if (answered) return undefined;
    const onKey = (e) => {
      if (e.target.closest('input,select,textarea') || e.metaKey || e.ctrlKey || e.altKey || sheetOpen()) return;
      if (e.key === 'Backspace') setPlaced((p) => p.slice(0, -1));
      else if (e.key === 'Enter' && full && !e.target.closest('button')) check();
      else if (e.key === '0') onAnswer(null, false, null);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answered, full, placed]);

  // after answering: the learner's order with each tile marked (nothing placed when given up)
  const marks = answered && answered.result;
  const shown = answered && !marks ? [] : placed;

  return (
    <div className="lo">
      <div className="lo-listen">
        {speech.supported && (
          <>
            <button type="button" className={'btn small' + (speech.speakingId === 'order' ? ' speaking' : '')} onClick={() => say()}>
              <Icon name="audio" /> Nghe lại
            </button>
            <button type="button" className="btn secondary small" onClick={() => say(SLOW)}>
              <Icon name="speed" /> Nghe chậm
            </button>
          </>
        )}
        {!answered && speech.supported && (
          <button type="button" className={'chip' + (hint ? ' active' : '')} aria-pressed={hint} onClick={() => setHint(!hint)}>
            <Icon name="hint" /> Gợi ý nghĩa
          </button>
        )}
      </div>
      {(hint || answered) && q.sentenceVi && <p className="lo-vi">{q.sentenceVi}</p>}

      <div className={'lo-line' + (shown.length ? '' : ' empty')} aria-label="Câu bạn ghép">
        {shown.length === 0 && !answered && <span className="lo-placeholder">Bấm các mảnh bên dưới theo thứ tự câu vừa nghe</span>}
        {shown.map((i, k) => (
          <button
            key={i}
            type="button"
            className={'lo-tile han' + (marks ? (marks[k] ? ' ok' : ' bad') : '')}
            onClick={() => take(i)}
            disabled={!!answered}
          >
            {q.tiles[i]}
          </button>
        ))}
        {shown.length > 0 && <span className="lo-end han">{orderEnd(q.sentence)}</span>}
      </div>

      {!answered && (
        <div className="lo-pool" aria-label="Các mảnh">
          {q.start.map((i) => (
            <button key={i} type="button" className={'lo-tile han' + (placed.includes(i) ? ' used' : '')} disabled={placed.includes(i)} onClick={() => put(i)}>
              {q.tiles[i]}
            </button>
          ))}
        </div>
      )}

      {!answered && (
        <div className="lo-actions">
          <button type="button" className="btn" disabled={!full} onClick={check}>
            <Icon name="check" /> Kiểm tra
          </button>
          <button type="button" className="btn secondary" disabled={!placed.length} onClick={() => setPlaced([])}>
            <Icon name="retry" /> Xếp lại
          </button>
          <button type="button" className="link-btn fb-skip" onClick={() => onAnswer(null, false, null)}>
            <Icon name="question" /> Không biết <kbd>0</kbd>
          </button>
        </div>
      )}
    </div>
  );
}
