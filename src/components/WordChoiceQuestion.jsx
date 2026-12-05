import { useEffect } from 'react';
import Icon from './Icon.jsx';
import { sheetOpen } from './Sheet.jsx';

// Vocabulary multiple choice: meaning, hanzi, pinyin, listen and fill questions. Remount (via `key`) per question.
// Keys 1–4 pick an option; "Không biết" (or 0) gives up, which counts as wrong and shows the answer.
export default function WordChoiceQuestion({ q, answered, onAnswer, speech }) {
  const target = q.target || q.word;
  useEffect(() => {
    if (q.type === 'listen') speech.speak(target[0], 'quiz-listen');
    // play once when the question appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  useEffect(() => {
    if (answered) return undefined;
    const onKey = (e) => {
      if (e.target.closest('input,select,textarea') || e.metaKey || e.ctrlKey || e.altKey || sheetOpen()) return;
      const i = Number(e.key) - 1;
      if (e.key === '0') onAnswer(null, false);
      else if (i >= 0 && i < q.options.length) onAnswer(q.options[i], q.options[i] === q.answer);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answered, onAnswer, q]);

  return (
    <>
      <Prompt q={q} speech={speech} />
      <div className="fb-options">
        {q.options.map((opt, i) => {
          let cls = 'fb-opt' + (q.type === 'meaning' || q.type === 'pick-pinyin' ? ' text' : '');
          if (answered) {
            if (opt === q.answer) cls += ' correct';
            else if (opt === answered.given) cls += ' wrong';
          }
          return (
            <button key={opt} className={cls} onClick={() => !answered && onAnswer(opt, opt === q.answer)}>
              <kbd className="fb-key" aria-hidden="true">{i + 1}</kbd>
              {opt}
            </button>
          );
        })}
      </div>
      {!answered && (
        <button type="button" className="link-btn fb-skip" onClick={() => onAnswer(null, false)}>
          <Icon name="question" /> Không biết <kbd>0</kbd>
        </button>
      )}
    </>
  );
}

function Prompt({ q, speech }) {
  const w = q.word;
  const target = q.target || w;
  if (q.type === 'meaning' || q.type === 'pick-pinyin') return <div className="quiz-prompt hanzi">{target[0]}</div>;
  if (q.type === 'hanzi') return <div className="quiz-prompt">{target[2]}</div>;
  if (q.type === 'listen') {
    return (
      <div className="quiz-prompt">
        <button className={'btn' + (speech.speakingId === 'quiz-listen' ? ' speaking' : '')} onClick={() => speech.speak(target[0], 'quiz-listen')}>
          <Icon name="audio" /> Nghe lại
        </button>
      </div>
    );
  }
  const sentence = q.sentence || w[3];
  const at = sentence.indexOf(w[0]);
  return (
    <>
      <div className="fb-hint"><Icon name="hint" /> Gợi ý nghĩa của từ: {w[2]}</div>
      <div className="fb-sentence">
        {sentence.slice(0, at)}
        <span className="fb-blank">＿＿＿</span>
        {sentence.slice(at + w[0].length)}
      </div>
    </>
  );
}
