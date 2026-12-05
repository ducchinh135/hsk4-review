import { useEffect, useState } from 'react';
import ChoiceBlank from '../components/ChoiceBlank.jsx';
import LessonTabs from '../components/LessonTabs.jsx';
import OrderQuestion from '../components/OrderQuestion.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useRunXp } from '../hooks/useProgress.js';
import {
  FILTER_NAMES,
  POINT_BY_ID,
  buildGrammarQuiz,
  checkOrder,
  filterPoints,
  grammarKey,
  grammarProgress,
  loadGrammarFilter,
  pointsOf,
  retryQuiz,
  reviewPoints,
} from '../grammar.js';
import { LESSON_LABELS } from '../lessons.js';
import { Link } from '../router.jsx';
import Icon from '../components/Icon.jsx';

const REVIEW_MAX = 30;
const theoryLink = (id) => '/grammar#' + id;

// One practice run: every question of the chosen lesson's points under the grammar filter (scope
// "lesson"), or of every "needs review" point, at most 30 questions (scope "review"). Built once on
// mount; the shell remounts the page (key = viewVersion) when the lesson or account data changes.
export default function GrammarPracticePage({ scope }) {
  const { lesson, selectLesson, marks, progress } = useApp();
  const { getMark, setMark, toggleMark } = marks;
  const review = scope === 'review';
  const max = review ? REVIEW_MAX : Infinity;

  const [source] = useState(() => {
    const filter = loadGrammarFilter();
    const picked = review ? { points: reviewPoints(getMark), fellBack: false } : filterPoints(pointsOf(lesson), filter, getMark);
    return { ...picked, filter };
  });
  const fresh = (questions, run) => ({ questions, run, index: 0, answers: {}, showDone: false });
  const [state, setState] = useState(() => fresh(buildGrammarQuiz(source.points, { max }), 0));
  const restart = (questions) => {
    xp.reset();
    setState((s) => fresh(questions, s.run + 1));
  };
  const go = (i) => setState((s) => ({ ...s, index: i, showDone: false }));
  const finish = () => setState((s) => ({ ...s, showDone: true }));

  const { questions, run, index, answers, showDone } = state;
  const xp = useRunXp(progress, 'grammar');
  useEffect(() => {
    if (showDone) xp.finish();
  }, [showDone, xp]);
  const n = questions.length;
  const answerList = Object.values(answers);
  const answeredCount = answerList.length;
  const score = answerList.filter((a) => a.ok).length;

  let body;
  if (!n) {
    body = (
      <div className="fillblank-box quiz-done">
        <div className="filter-note">{review ? <>Chưa có điểm ngữ pháp nào cần ôn. <Icon name="celebrate" /></> : 'Nội dung bài này đang được soạn.'}</div>
        <div className="controls">
          <Link to="/grammar" className="btn secondary">
            <Icon name="grammar" /> Về Lý thuyết
          </Link>
        </div>
      </div>
    );
  } else if (showDone) {
    const wrongQs = questions.filter((_, i) => answers[i] && !answers[i].ok);
    const wrongIds = [...new Set(wrongQs.map((q) => q.pointId))];
    const runIds = [...new Set(questions.map((q) => q.pointId))];
    body = (
      <div className="fillblank-box quiz-done">
        <h2>
          Kết quả: {score} / {n} (Đã làm {answeredCount} / {n} câu)
        </h2>
        {wrongIds.length ? (
          <div className="quiz-wrong">
            <div className="quiz-label">Điểm ngữ pháp có câu sai</div>
            {wrongIds.map((id) => (
              <div key={id} className="quiz-reveal bad">
                <Link to={theoryLink(id)}><Icon name="grammar" /> {POINT_BY_ID[id].title}</Link>
              </div>
            ))}
          </div>
        ) : answeredCount > 0 ? (
          <div className="srs-note"><Icon name="celebrate" /> Không sai câu nào!</div>
        ) : (
          <div className="filter-note">Bạn chưa trả lời câu nào.</div>
        )}
        {review && (
          <div className="grammar-review-marks">
            <div className="quiz-label">Đánh dấu “Đã nắm” để bỏ khỏi danh sách cần ôn</div>
            {runIds.map((id) => {
              const key = grammarKey(id);
              return (
                <div key={id} className="grammar-review-row">
                  <span>{POINT_BY_ID[id].title}</span>
                  <button type="button" className={'mark-btn' + (getMark(key) === 'k' ? ' active' : '')} data-s="k" onClick={() => toggleMark(key, 'k')}>
                    <Icon name="correct" /> Đã nắm
                  </button>
                </div>
              );
            })}
          </div>
        )}
        <div className="controls">
          {wrongQs.length > 0 && (
            <button className="btn" onClick={() => restart(retryQuiz(wrongQs))}>
              <Icon name="retry" /> Làm lại câu sai
            </button>
          )}
          <button className="btn" onClick={() => restart(buildGrammarQuiz(source.points, { max }))}>
            <Icon name="shuffle" /> Làm lượt mới
          </button>
          <Link to="/grammar" className="btn secondary">
            <Icon name="grammar" /> Về Lý thuyết
          </Link>
        </div>
      </div>
    );
  } else {
    const q = questions[index];
    const answered = answers[index] || null;
    const point = POINT_BY_ID[q.pointId];
    const answer = (given, ok) => {
      if (answered) return;
      xp.answer(ok);
      const key = grammarKey(q.pointId);
      if (!ok && getMark(key) !== 'r') setMark(key, 'r');
      setState((s) => ({ ...s, answers: { ...s.answers, [index]: { given, ok } } }));
    };
    body = (
      <div className="fillblank-box">
        {/* The point's title is shown only after answering: it would give the answer away. */}
        <div className="progress">
          Câu {index + 1} / {n} · {q.type === 'order' ? 'Sắp xếp thành câu' : 'Chọn từ điền vào chỗ trống'}
        </div>
        {q.type === 'order' && <div className="order-vi">{q.vi}</div>}
        {q.type === 'order' ? (
          <OrderQuestion key={run + ':' + index} q={q} answered={answered} onAnswer={(given) => answer(given, checkOrder(given, q))} />
        ) : (
          <ChoiceBlank key={run + ':' + index} q={q} answered={answered} onAnswer={(opt) => answer(opt, opt === q.answer)} />
        )}
        {answered && (
          <div className={'quiz-reveal ' + (answered.ok ? 'ok' : 'bad')}>
            <div>
              {answered.ok ? <><Icon name="correct" /> Đúng</> : <><Icon name="wrong" /> Sai</>}
              {q.type === 'order' && ' · ' + q.answer}
            </div>
            {q.type === 'choice' && <div className="quiz-reveal-sub">{q.explain}</div>}
            <div className="quiz-reveal-sub">
              <Link to={theoryLink(q.pointId)}><Icon name="grammar" /> Xem lý thuyết: {point.title}</Link>
            </div>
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
            <button key={'done' + index} className="btn" autoFocus={!!answered} onClick={finish}>
              Xem kết quả →
            </button>
          )}
          {answeredCount > 0 && index + 1 < n && (
            <button className="btn secondary" onClick={finish}>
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

  return (
    <div className="panel practice-room">
      {!review && <LessonTabs lesson={lesson} getMark={getMark} onSelect={selectLesson} progress={grammarProgress(getMark)} />}
      <div className="exercise-top">
        <Link to="/grammar" className="link-btn">
          ← Lý thuyết
        </Link>
        <span className="exercise-summary">
          {review ? 'Ôn các điểm cần ôn' : `${LESSON_LABELS[lesson]} · ${FILTER_NAMES[source.filter]}`} · {source.points.length} điểm · {n} câu
        </span>
      </div>
      {source.fellBack && <div className="filter-note">Chưa có điểm nào ở mục “{FILTER_NAMES[source.filter]}” nên đang luyện cả bài.</div>}
      {body}
      {n > 0 && (
        <div className="question-grid-wrap">
          <div className="question-grid-header">
            <span className="quiz-label">Danh sách câu</span>
            <span className="question-grid-stat">
              Đã làm {answeredCount}/{n} (Đúng {score})
            </span>
          </div>
          <div className="question-grid">
            {questions.map((_, i) => {
              const a = answers[i];
              const cls = 'q-num' + (i === index && !showDone ? ' current' : '') + (a ? (a.ok ? ' correct' : ' wrong') : '');
              return (
                <button key={i} type="button" className={cls} onClick={() => go(i)} aria-label={`Câu ${i + 1}`}>
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
