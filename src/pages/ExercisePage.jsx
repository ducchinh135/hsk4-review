import { useEffect, useState } from 'react';
import WordChoiceQuestion from '../components/WordChoiceQuestion.jsx';
import { FILTER_LABELS } from '../components/FilterBar.jsx';
import ListenOrderQuestion from '../components/ListenOrderQuestion.jsx';
import PinyinQuestion from '../components/PinyinQuestion.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useRunXp } from '../hooks/useProgress.js';
import { ALL_WORDS, LESSON_LABELS, WORD_BY_HANZI } from '../lessons.js';
import { QUIZ_TYPES, buildQuiz } from '../quiz.js';
import { Link } from '../router.jsx';
import Icon from '../components/Icon.jsx';
import { sheetOpen } from '../components/Sheet.jsx';
import WordSheet from '../components/WordSheet.jsx';
import { saveVocabRun } from '../vocabRuns.js';

const TYPE_LABEL = Object.fromEntries(QUIZ_TYPES);

// One practice run of a single exercise type with all questions of the lesson and a numbered grid to jump between questions.
// `review`: the mistakes notebook's run instead, over the words marked "needs review" (at most 30 questions).
export default function ExercisePage({ type, review = false }) {
  const app = useApp();
  const { lesson, filter, marks, speech, progress } = app;
  const [reviewWords] = useState(() => ALL_WORDS.filter((w) => marks.getMark(w[0]) === 'r'));
  const words = review ? reviewWords : app.words;
  const lessonWords = review ? ALL_WORDS : app.lessonWords;
  const { getMark, setMark } = marks;
  const canSpeak = speech.supported;

  // state: { questions, index, answers: { [i]: { given, ok, result, hanzi, type } }, showDone }
  const fresh = (pool) => ({
    questions: buildQuiz(pool, { types: [type], count: review ? 30 : 'all', scope: review ? 'core' : 'all' }, lessonWords, ALL_WORDS, { canSpeak }),
    index: 0,
    answers: {},
    showDone: false,
  });
  const [state, setState] = useState(() => fresh(words));
  const [detail, setDetail] = useState(null); // hanzi shown in the word sheet
  const restart = (pool) => {
    xp.reset();
    speech.cancel();
    setState(fresh(pool));
  };
  const go = (i) => {
    speech.cancel();
    setState((s) => ({ ...s, index: i, showDone: false }));
  };

  const { questions, index, answers, showDone } = state;
  const xp = useRunXp(progress, 'vocab');
  const n = questions.length;
  const answerList = Object.values(answers);
  const answeredCount = answerList.length;
  const score = answerList.filter((r) => r.ok).length;
  useEffect(() => {
    if (!showDone) return;
    xp.finish();
    // the lesson page shows the last run of each type as the status of that study mode
    if (!review) saveVocabRun(lesson, type, { score, answered: answeredCount, n });
    // once per time the result is shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showDone]);

  // Enter or → moves on once the question is answered (keys 1–4 / 0 answer it, see WordChoiceQuestion)
  const current = !showDone && n ? answers[index] : null;
  useEffect(() => {
    if (!current) return undefined;
    const onKey = (e) => {
      if ((e.key !== 'Enter' && e.key !== 'ArrowRight') || e.metaKey || e.ctrlKey || e.altKey || sheetOpen()) return;
      // a focused button or link keeps its own Enter (a clicked answer option does not count)
      if (e.target.closest('input,select,textarea,a') || (e.target.closest('button') && !e.target.closest('.fb-opt'))) return;
      e.preventDefault();
      if (index + 1 < n) go(index + 1);
      else setState((s) => ({ ...s, showDone: true }));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, index, n]);

  const backTo = review ? '/mistakes' : '/vocab/' + lesson;
  const backLabel = review ? '← Sổ lỗi sai' : '← ' + LESSON_LABELS[lesson];
  const back = (
    <Link to={backTo} className="btn secondary">
      {backLabel}
    </Link>
  );

  let body;
  if (!n) {
    body = (
      <div className="fillblank-box quiz-done">
        <div className="filter-note">Không có từ nào phù hợp với dạng “{TYPE_LABEL[type]}” trong tập từ đang chọn.</div>
        <div className="controls">{back}</div>
      </div>
    );
  } else if (showDone) {
    const wrongHanzis = [...new Set(answerList.filter((r) => !r.ok).map((r) => r.hanzi))];
    const wrong = wrongHanzis.map((h) => WORD_BY_HANZI[h]).filter(Boolean);
    body = (
      <div className="fillblank-box quiz-done">
        <h2>
          Kết quả: {score} / {n} (Đã làm {answeredCount} / {n} câu)
        </h2>
        {wrong.length ? (
          <div className="quiz-wrong">
            <div className="quiz-label">Các từ trả lời sai</div>
            {wrong.map((w) => (
              <div key={w[0]} className="quiz-reveal bad">
                {w[0]} · {w[1]} · {w[2]}
              </div>
            ))}
          </div>
        ) : answeredCount > 0 ? (
          <div className="srs-note"><Icon name="celebrate" /> Không sai câu nào!</div>
        ) : (
          <div className="filter-note">Bạn chưa trả lời câu nào.</div>
        )}
        <div className="controls">
          {wrong.length > 0 && (
            <button className="btn" onClick={() => restart(wrong)}>
              <Icon name="retry" /> Làm lại câu sai
            </button>
          )}
          <button className="btn" onClick={() => restart(words)}>
            <Icon name="shuffle" /> Xáo trộn làm lại
          </button>
          {back}
        </div>
      </div>
    );
  } else {
    const q = questions[index];
    const answered = answers[index] || null;
    const target = q.target || q.word;
    const sentence = q.sentence || q.word[3];
    const sentenceVi = q.sentenceVi ?? q.word[4];
    const answer = (given, ok, result) => {
      if (answered) return;
      xp.answer(ok);
      const h = q.word[0];
      if (!ok) {
        if (getMark(h) !== 'r') setMark(h, 'r');
      }
      speech.speak(q.type === 'fill' || q.type === 'order' ? sentence : target[0], 'quiz');
      setState((s) => ({
        ...s,
        answers: { ...s.answers, [index]: { given, ok, result, hanzi: h, type: q.type } },
      }));
    };
    const sectionBadge = q.isExtended
      ? q.type === 'fill'
        ? <><Icon name="extra" /> Câu mở rộng</>
        : <><Icon name="extra" /> Từ mở rộng</>
      : <><Icon name="grammar" /> Từ vựng chính</>;
    body = (
      <div className="fillblank-box">
        <div className="progress">
          Câu {index + 1} / {n} · {TYPE_LABEL[q.type]} · <span className={'q-section-tag' + (q.isExtended ? ' ext' : ' core')}>{sectionBadge}</span>
        </div>
        {q.type === 'pinyin' ? (
          <PinyinQuestion key={index} q={q} answered={answered} onAnswer={answer} />
        ) : q.type === 'order' ? (
          <ListenOrderQuestion key={index} q={q} answered={answered} onAnswer={answer} speech={speech} />
        ) : (
          <WordChoiceQuestion key={index} q={q} answered={answered} onAnswer={answer} speech={speech} />
        )}
        {answered && (
          <div className={'quiz-reveal ' + (answered.ok ? 'ok' : 'bad')}>
            <div>
              {answered.ok ? <Icon name="correct" /> : <Icon name="wrong" />}{' '}
              {target[0]} · {target[1]} · {target[2]}
            </div>
            {q.isPhrase && (
              <div className="quiz-reveal-sub">
                Từ vựng bài: {q.word[0]} · {q.word[1]} · {q.word[2]}
              </div>
            )}
            <button type="button" className="link-btn quiz-detail" onClick={() => { speech.cancel(); setDetail(q.word[0]); }}>
              <Icon name="detail" /> Xem chi tiết từ {q.word[0]} · cách viết →
            </button>
            {(q.type === 'fill' || q.type === 'order') && sentenceVi && (
              <div className="quiz-reveal-sub">
                {sentence} — {sentenceVi}
              </div>
            )}
          </div>
        )}
        <div className="controls">
          <button className="btn secondary" onClick={() => go((index - 1 + n) % n)}>
            ← Câu trước
          </button>
          {index + 1 < n ? (
            <button key={'next' + index} className="btn" autoFocus={!!answered} onClick={() => go(index + 1)}>
              Câu tiếp →
            </button>
          ) : (
            <button key={'done' + index} className="btn" autoFocus={!!answered} onClick={() => setState((s) => ({ ...s, showDone: true }))}>
              Xem kết quả →
            </button>
          )}
          {answeredCount > 0 && index + 1 < n && (
            <button className="btn secondary" onClick={() => setState((s) => ({ ...s, showDone: true }))}>
              <Icon name="finish" /> Kết quả ({score}/{answeredCount})
            </button>
          )}
        </div>
        <div className="fb-score">
          Đã làm: {answeredCount} / {n} · Đúng: {score}
        </div>
      </div>
    );
  }

  const coreIndices = [];
  const extIndices = [];
  questions.forEach((q, i) => {
    if (q.isExtended) extIndices.push(i);
    else coreIndices.push(i);
  });

  const renderGridGroup = (indices, title, subtitle) => {
    if (!indices.length) return null;
    const doneInGroup = indices.filter((i) => answers[i]).length;
    const okInGroup = indices.filter((i) => answers[i]?.ok).length;
    return (
      <div className="question-grid-wrap">
        <div className="question-grid-header">
          <span className="quiz-label">{title}</span>
          <span className="question-grid-stat">
            {subtitle} · Đã làm {doneInGroup}/{indices.length} (Đúng {okInGroup})
          </span>
        </div>
        <div className="question-grid">
          {indices.map((i) => {
            const a = answers[i];
            const cls =
              'q-num' +
              (i === index && !showDone ? ' current' : '') +
              (a ? (a.ok ? ' correct' : ' wrong') : '');
            return (
              <button
                key={i}
                type="button"
                className={cls}
                onClick={() => go(i)}
                aria-label={`Câu ${i + 1}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="panel practice-room">
      <div className="exercise-top">
        <Link to={backTo} className="link-btn">
          {backLabel}
        </Link>
        <span className="exercise-summary">
          {review ? `Ôn từ cần ôn · ${TYPE_LABEL[type]} · ${words.length} từ · ${n} câu` : `${TYPE_LABEL[type]} · ${LESSON_LABELS[lesson]} · ${FILTER_LABELS[filter]} · ${words.length} từ · ${n} câu`}
        </span>
      </div>
      {body}
      {n > 0 && (
        <>
          {renderGridGroup(
            coreIndices,
            <><Icon name="grammar" /> Phần 1: Từ vựng chính (Câu 1 – {coreIndices.length})</>,
            'Ôn từ gốc trong bài'
          )}
          {renderGridGroup(
            extIndices,
            <><Icon name="extra" /> Phần 2: {type === 'fill' || type === 'order' ? 'Câu bài tập mở rộng' : 'Từ & cụm từ mở rộng'} (Câu {coreIndices.length + 1} – {n})</>,
            type === 'fill' || type === 'order' ? 'Luyện thêm ngữ cảnh câu mới' : 'Luyện cụm từ ghép theo sách HSK 4'
          )}
        </>
      )}
      <WordSheet hanzi={detail} onClose={() => setDetail(null)} />
    </div>
  );
}
