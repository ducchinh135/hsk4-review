import { useCallback, useEffect, useState } from 'react';
import LessonSelect from '../components/LessonSelect.jsx';
import { useApp } from '../context/AppContext.jsx';
import { useRunXp } from '../hooks/useProgress.js';
import { LESSON_LABELS } from '../lessons.js';
import { Link } from '../router.jsx';
import { GRADE_MARK, SOURCES, gradeCard, isDone, pickSessionWords, startSession } from '../session.js';
import { store } from '../store.js';
import Icon from '../components/Icon.jsx';

const SOURCE_KEY = 'hsk4_session_source';
const GRADES = [
  ['again', 'Quên', 'gặp lại cuối phiên', '1'],
  ['hard', 'Khó', 'đánh dấu cần ôn', '2'],
  ['good', 'Nhớ', 'đánh dấu đã thuộc', '3'],
];

function loadSource() {
  try {
    const s = store.getItem(SOURCE_KEY);
    return SOURCES.some(([k]) => k === s) ? s : 'due';
  } catch {
    return 'due';
  }
}

// A flashcard session: about 20 cards from the lesson, each flipped and graded Quên / Khó / Nhớ,
// then a summary. The page remounts when the lesson changes, which starts a new session.
export default function ReviewPage() {
  const { lesson, selectLesson, lessonWords, marks, speech, progress } = useApp();
  const run = useRunXp(progress, 'card');
  const [source, setSource] = useState(loadSource);
  const newSession = useCallback((src) => startSession(pickSessionWords(lessonWords, marks.getMark, src)), [lessonWords, marks.getMark]);
  const [session, setSession] = useState(() => newSession(source));
  const [flipped, setFlipped] = useState(false);
  const done = isDone(session);
  const card = done ? null : session.queue[session.pos];

  useEffect(() => {
    if (card) speech.autoSpeak(card[0]);
    // speak once per card shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.pos, done]);

  const restart = (src = source) => {
    run.reset();
    speech.cancel();
    setFlipped(false);
    setSession(newSession(src));
  };
  const pickSource = (s) => {
    setSource(s);
    try {
      store.setItem(SOURCE_KEY, s);
    } catch {
      /* ignore */
    }
    restart(s);
  };
  const grade = useCallback(
    (g) => {
      if (!card) return;
      marks.setMark(card[0], GRADE_MARK[g]);
      speech.cancel();
      setFlipped(false);
      run.answer(g !== 'again');
      const next = gradeCard(session, g);
      setSession(next);
      if (isDone(next)) run.finish();
    },
    [card, marks, speech, run, session]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input,select,textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' && card) {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped) {
        const g = GRADES.find((x) => x[3] === e.key);
        if (g) grade(g[0]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card, flipped, grade]);

  const shown = Math.min(session.pos + (done ? 0 : 1), session.queue.length);
  const pct = session.queue.length ? (session.pos / session.queue.length) * 100 : 0;
  const sp = (text, id) => (e) => {
    e.stopPropagation();
    speech.speak(text, id);
  };

  return (
    <div className="session">
      <div className="session-top">
        <button type="button" className="icon-btn" aria-label="Bắt đầu lại phiên" title="Bắt đầu lại phiên" onClick={() => restart()}>
          <Icon name="retry" />
        </button>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={session.queue.length} aria-valuenow={session.pos}>
          <i style={{ width: pct + '%' }} />
        </div>
        <b className="session-count">
          {shown} / {session.queue.length}
        </b>
        <LessonSelect lesson={lesson} getMark={marks.getMark} onSelect={selectLesson} />
      </div>

      <div className="session-body">
        <div className="session-main">
        {done ? (
          <div className="card session-done">
            <div className="session-done-icon"><Icon name="celebrate" /></div>
            <h2>Xong phiên ôn {LESSON_LABELS[lesson]}!</h2>
            <p className="muted">{session.total} thẻ</p>
            <div className="tally">
              <span className="g-good">Nhớ {session.tally.good}</span>
              <span className="g-hard">Khó {session.tally.hard}</span>
              <span className="g-again">Quên {session.tally.again}</span>
            </div>
            <div className="controls">
              <button type="button" className="btn" onClick={() => restart()}>
                Ôn phiên mới
              </button>
              <Link to="/vocab/words" className="btn secondary">
                Xem danh sách từ
              </Link>
            </div>
          </div>
        ) : (
          <div className={'card study-card' + (flipped ? ' flipped' : '')} onClick={() => !flipped && setFlipped(true)}>
            {speech.supported && (
              <button type="button" className={'speak-btn mini study-speak' + (speech.speakingId === 'sc-w' ? ' speaking' : '')} aria-label="Nghe từ" onClick={sp(card[0], 'sc-w')}>
                <Icon name="audio" />
              </button>
            )}
            <div className="study-hanzi">{card[0]}</div>
            {flipped ? (
              <>
                <div className="study-pinyin">{card[1]}</div>
                <div className="study-meaning">{card[2]}</div>
                {card[3] && (
                  <div className="study-example">
                    <div className="zh">
                      {card[3]}{' '}
                      {speech.supported && (
                        <button type="button" className="link-btn" aria-label="Nghe câu" onClick={sp(card[3], 'sc-s')}>
                          <Icon name="audio" />
                        </button>
                      )}
                    </div>
                    {card[4] && <div className="vi">{card[4]}</div>}
                  </div>
                )}
              </>
            ) : (
              <div className="study-hint">Đọc to, rồi chạm thẻ hoặc bấm Space để lật</div>
            )}
          </div>
        )}
        {!done && (
          <div className="grade-bar">
            {flipped ? (
              GRADES.map(([g, label, sub, key]) => (
                <button key={g} type="button" className={'grade-btn g-' + g} onClick={() => grade(g)}>
                  {label}
                  <small>
                    <kbd>{key}</kbd> {sub}
                  </small>
                </button>
              ))
            ) : (
              <button type="button" className="btn grade-flip" onClick={() => setFlipped(true)}>
                Lật thẻ <small>Space</small>
              </button>
            )}
          </div>
        )}
        </div>

        <aside className="session-side">
          <div className="card side-box">
            <div className="side-box-title">Phiên này</div>
            <div className="tally-row g-good"><span><Icon name="correct" /> Nhớ</span><b>{session.tally.good}</b></div>
            <div className="tally-row g-hard"><span><Icon name="hard" /> Khó</span><b>{session.tally.hard}</b></div>
            <div className="tally-row g-again"><span><Icon name="retry" /> Quên</span><b>{session.tally.again}</b></div>
          </div>
          <div className="card side-box">
            <div className="side-box-title">Ôn gì?</div>
            <div className="source-chips" role="group" aria-label="Nguồn thẻ">
              {SOURCES.map(([k, label]) => (
                <button key={k} type="button" className={'chip' + (k === source ? ' active' : '')} onClick={() => pickSource(k)}>
                  {label}
                </button>
              ))}
            </div>
            {speech.supported && (
              <label className="side-toggle-row">
                <input type="checkbox" checked={speech.auto} onChange={(e) => speech.setAutoSpeak(e.target.checked)} /> Tự đọc từ mới
              </label>
            )}
          </div>
        </aside>
      </div>

    </div>
  );
}
