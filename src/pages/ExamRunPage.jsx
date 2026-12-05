import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ListeningPaper, ReadingPaper, WritingPaper } from '../components/ExamPaper.jsx';
import ExamNav from '../components/ExamNav.jsx';
import Sheet from '../components/Sheet.jsx';
import { useMedia } from '../hooks/useMedia.js';
import { useApp } from '../context/AppContext.jsx';
import { useRunXp } from '../hooks/useProgress.js';
import { EXAM_MINUTES, SECTIONS, SECTION_NAME, TOTALS, WRITING_MINUTES, answeredCount, audioUrl, clipsOf, examKey, gapOf, getAttempt, gradeTest, isAnswered, isRight, listeningOf, mmss, newAttemptId, saveAttempt, loadExamDisplay, saveResult, scaled, score300, scoresOf, screensOf, sectionQuestions, testByNo, testName } from '../exam.js';
import { Link } from '../router.jsx';
import Icon from '../components/Icon.jsx';

const jump = (no) => document.getElementById('q' + no)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
const COUNT = { listening: 45, reading: 40, writing: 15 };
const TABS = [...SECTIONS, 'writing'];

// All three sections graded: { listening, reading, writing, byNo }.
function gradeAll(test, answers) {
  const l = gradeTest(test, answers, 'listening');
  const r = gradeTest(test, answers, 'reading');
  const w = gradeTest(test, answers, 'writing');
  return { listening: l, reading: r, writing: w, byNo: { ...l.byNo, ...r.byNo, ...w.byNo } };
}

// Plays the 45 listening clips of a real exam one after another with the exam's answering time after
// each (10 s in part 1, 17 s after): no pause, no replay. Tells the page which question it is on and
// calls `onEnd` after the last answering time.
function ExamAudio({ test, onNow, onEnd }) {
  const ref = useRef(null);
  const qs = listeningOf(test);
  const [cur, setCur] = useState(1);
  const [stage, setStage] = useState('play'); // 'play' | 'wait'
  const [wait, setWait] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const [failed, setFailed] = useState(false);
  const onNowRef = useRef(onNow);
  onNowRef.current = onNow;
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;

  const startWait = () => {
    setWait(gapOf(test, cur));
    setStage('wait');
  };

  useEffect(() => {
    onNowRef.current(cur);
    if (stage !== 'play') return;
    const a = ref.current;
    const clips = clipsOf(test, qs[cur - 1]);
    a.src = audioUrl(clips[clips.length - 1].file);
    setFailed(false);
    a.play().then(() => setBlocked(false), () => setBlocked(true));
    // one clip per question (the passage of a shared pair plays with its first question)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur, stage]);

  useEffect(() => {
    if (stage !== 'wait') return undefined;
    const id = setInterval(() => setWait((w) => w - 1), 1000);
    return () => clearInterval(id);
  }, [stage, cur]);

  useEffect(() => {
    if (stage !== 'wait' || wait > 0) return;
    if (cur < 45) {
      setCur(cur + 1);
      setStage('play');
    } else onEndRef.current();
  }, [stage, wait, cur]);

  return (
    <div className="exam-audio">
      <audio ref={ref} onEnded={startWait} onError={() => { setFailed(true); startWait(); }} />
      <div className="progress">
        Câu {cur} / 45 · {stage === 'play' ? <><Icon name="audio" /> Đang phát…</> : <><Icon name="writing" /> Thời gian làm bài: {wait} giây</>}
      </div>
      {blocked && stage === 'play' && (
        <button type="button" className="btn" onClick={() => ref.current.play().then(() => setBlocked(false), () => {})}>
          <Icon name="play" /> Bấm để phát
        </button>
      )}
      {failed && <div className="filter-note"><Icon name="warning" /> Không tải được audio câu này.</div>}
    </div>
  );
}

// One mock test in one of two modes, shown one screen at a time beside a question board. "study" (Ôn tập): every question is graded the
// moment it is answered (writing: when you press the button), with the transcript, translation and
// explanation, and the audio can be replayed at will. "real" (Thi thật): the whole listening section plays
// once at the exam's pace, then reading on a 40-minute clock, then writing on a 25-minute clock, and
// everything is graded at the end. Writing part 2 (a sentence about a picture) can only be checked by the
// learner against the book's sample ("Mình viết đúng" / "Chưa đúng"). Wrong questions are marked "needs
// review" in both. Progress is not kept across a reload.
//
// Every attempt is kept in the history (see exam.js): a practice one as you answer, a real one when handed
// in. With `attempt` the page shows a saved attempt again, graded, instead of starting a new one.
function ExamRun({ test: testNo, mode, attempt }) {
  const { marks, progress } = useApp();
  const test = testByNo(testNo);
  const reviewing = !!attempt;
  const real = mode === 'real' || reviewing;
  // practice: 2 XP a right answer, recorded when the page is left; real exam: XP when handed in
  const xp = useRunXp(progress, real ? 'exam-real' : 'exam');
  const all = TABS.flatMap((s) => sectionQuestions(test, s));
  const qOf = (no) => all.find((q) => q.no === no);

  const [answers, setAnswers] = useState(attempt ? attempt.answers : {});
  const [shown, setShown] = useState({}); // study: questions already graded
  const [selfMarks, setSelfMarks] = useState(attempt ? attempt.selfMarks || {} : {}); // writing part 2: 'ok' | 'bad' chosen by the learner
  const [phase, setPhase] = useState(reviewing ? 'result' : real ? 'ready' : 'study'); // real: ready | listening | reading | writing | result
  const [nowQ, setNowQ] = useState(0);
  const [result, setResult] = useState(attempt ? gradeAll(test, attempt.answers) : null);
  const attemptRef = useRef({ id: attempt ? attempt.id : newAttemptId(), at: attempt ? attempt.at : Date.now() });
  const [left, setLeft] = useState(EXAM_MINUTES * 60);
  const [leftW, setLeftW] = useState(WRITING_MINUTES * 60);
  const latest = useRef(answers);
  latest.current = answers;

  const markWrong = (no) => marks.getMark(examKey(test.test, no)) !== 'r' && marks.setMark(examKey(test.test, no), 'r');

  const onAnswer = (no, v) => {
    if (real ? phase === 'result' : shown[no]) return;
    setAnswers((a) => ({ ...a, [no]: v }));
    const q = qOf(no);
    // writing is typed text: it is graded when asked (onCheck), not on every keystroke
    if (!real && q.section !== 'writing' && isAnswered(q, v)) {
      setShown((s) => ({ ...s, [no]: true }));
      xp.answer(isRight(q, v));
      if (!isRight(q, v)) markWrong(no);
    }
  };
  const onCheck = (no) => {
    const q = qOf(no);
    setShown((s) => ({ ...s, [no]: true }));
    if (q.kind === 'sentence') xp.answer(isRight(q, answers[no]));
    if (q.kind === 'sentence' && !isRight(q, answers[no])) markWrong(no);
  };
  const onSelf = (no, v) => {
    setSelfMarks((m) => ({ ...m, [no]: v }));
    if (v === 'bad') markWrong(no);
  };

  const finish = () => {
    const res = gradeAll(test, latest.current);
    const { listening: l, reading: r, writing: w, byNo } = res;
    for (const no of Object.keys(byNo)) if (!byNo[no]) markWrong(Number(no));
    saveResult(test.test, { listening: l.score, reading: r.score, writing: w.score });
    if (!reviewing) {
      for (const ok of Object.values({ ...l.byNo, ...r.byNo })) xp.answer(ok);
      xp.finish({ score300: score300({ scores: scoresOf(test, latest.current), selfMarks: {} }).total });
    }
    setResult(res);
    setPhase('result');
    window.scrollTo(0, 0);
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  const reset = () => {
    xp.reset();
    setAnswers({});
    setShown({});
    setSelfMarks({});
    setResult(null);
    setLeft(EXAM_MINUTES * 60);
    setLeftW(WRITING_MINUTES * 60);
    attemptRef.current = { id: newAttemptId(), at: Date.now() };
    setNowQ(0);
    setPhase(real ? 'ready' : 'study');
    window.scrollTo(0, 0);
  };

  // keep the attempt in the history: a practice one as soon as it has an answer, a real one once handed in,
  // and a saved one when only the self-marks of writing part 2 change
  useEffect(() => {
    const { id, at } = attemptRef.current;
    if (reviewing) {
      if (selfMarks !== attempt.selfMarks && JSON.stringify(selfMarks) !== JSON.stringify(attempt.selfMarks || {})) saveAttempt({ ...attempt, selfMarks });
    } else if (real ? phase === 'result' : Object.keys(answers).length > 0) {
      saveAttempt({ id, test: test.test, mode: real ? 'real' : 'study', at, answers, selfMarks, scores: scoresOf(test, answers) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, selfMarks, phase]);

  // the reading and writing clocks; when one runs out the exam moves on
  useEffect(() => {
    if (!real || (phase !== 'reading' && phase !== 'writing')) return undefined;
    const set = phase === 'reading' ? setLeft : setLeftW;
    const id = setInterval(() => set((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [real, phase]);
  useEffect(() => {
    if (real && phase === 'reading' && left <= 0) setPhase('writing');
  }, [real, phase, left]);
  useEffect(() => {
    if (real && phase === 'writing' && leftW <= 0) finishRef.current();
  }, [real, phase, leftW]);

  const revealed = (no) => (real ? phase === 'result' : !!shown[no]);
  const okOf = (no) => (real ? !!result?.byNo[no] : isRight(qOf(no), answers[no]));
  const paperProps = { test, answers, onAnswer, revealed, okOf };
  const writingProps = { ...paperProps, onCheck: real ? undefined : onCheck, selfMarks, onSelf };
  const wide = useMedia('(min-width: 1024px)');
  // /exam/review/<id>#q58 (from the mistakes notebook) opens the saved attempt at that question
  useEffect(() => {
    const m = reviewing && /^#q(\d+)$/.exec(window.location.hash);
    if (m) setTimeout(() => jump(Number(m[1])), 50);
    // once, when the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 'one': a screen per question (or shared word bank / passage); 'all': a screen per section
  const [display] = useState(loadExamDisplay);
  const flat = useMemo(
    () => TABS.flatMap((sec) => (display === 'all' ? [{ sec, nos: sectionQuestions(test, sec).map((q) => q.no) }] : screensOf(test, sec).map((nos) => ({ sec, nos })))),
    [test, display]
  );
  const [at, setAt] = useState(0); // the screen on show, an index in `flat`
  const [flags, setFlags] = useState({}); // questions flagged to come back to
  const [boardOpen, setBoardOpen] = useState(false);
  const closeBoard = useCallback(() => setBoardOpen(false), []);
  // a real exam opens one section at a time; practice opens them all
  const canOpen = (sec) => !real || phase === sec;
  // in the real listening section the audio sets the pace: no jumping between questions
  const locked = real && phase === 'listening';
  const go = (i) => {
    setAt(i);
    setBoardOpen(false);
    window.scrollTo(0, 0);
  };
  const goNo = (no, follow = false) => {
    if (locked && !follow) return;
    const i = flat.findIndex((x) => x.nos.includes(no));
    if (i < 0 || !canOpen(flat[i].sec)) return;
    if (i !== at) go(i);
    else setBoardOpen(false);
    // a whole section on one screen: bring the question into view
    if (display === 'all') setTimeout(() => jump(no), 0);
  };
  const goNoRef = useRef(goNo);
  goNoRef.current = goNo;
  // a new section of the real exam starts on its first screen; the listening screen follows the audio
  useEffect(() => {
    if (real && (phase === 'reading' || phase === 'writing')) goNoRef.current(sectionQuestions(test, phase)[0].no);
  }, [real, phase, test]);
  useEffect(() => {
    if (real && phase === 'listening' && nowQ) goNoRef.current(nowQ, true);
  }, [real, phase, nowQ]);
  // graded state of a question for the board: true / false, or undefined while not graded
  const stateOf = (no) => {
    if (!revealed(no)) return undefined;
    const q = qOf(no);
    if (q.kind === 'free') return selfMarks[no] === 'ok' ? true : selfMarks[no] === 'bad' ? false : undefined;
    return okOf(no);
  };

  const studyDone = Object.keys(shown).length;
  const studyRight = Object.keys(shown).filter((no) => isRight(qOf(Number(no)), answers[no])).length;
  const top = (
    <div className="exercise-top">
      <Link to={reviewing ? '/exam/history' : '/exam'} className="link-btn">
        ← {reviewing ? 'Lịch sử' : 'Các đề'}
      </Link>
      <span className="exercise-summary">
        {testName(test)} · {reviewing ? <><Icon name="search" /> Xem lại {attempt.mode === 'real' ? 'thi thật' : 'ôn tập'} · {new Date(attempt.at).toLocaleString('vi-VN')}</> : real ? <><Icon name="time" /> Thi thật</> : <><Icon name="grammar" /> Ôn tập</>}
      </span>
    </div>
  );

  // ---- real exam: before it starts
  if (real && phase === 'ready') {
    return (
      <div className="panel">
        {top}
        <div className="fillblank-box quiz-done">
          <h2>Thi thật · {testName(test)}</h2>
          <div className="rd-note">
            <p>Phần <b>Nghe</b> (45 câu, khoảng 30 phút): audio phát <b>một lần</b>, không tua lại, không dừng. Sau mỗi câu có thời gian làm bài (10 giây ở phần 1, 17 giây ở phần 2–3), rồi tự sang câu tiếp.</p>
            <p>Tiếp theo là phần <b>Đọc</b> (40 câu, {EXAM_MINUTES} phút), rồi phần <b>Viết</b> (15 câu, {WRITING_MINUTES} phút). Hết giờ thì tự chuyển phần. Khi nộp bài, cả ba phần được chấm cùng lúc.</p>
            <p>Hãy bật loa hoặc đeo tai nghe, và đừng đóng tab trong khi nghe.</p>
          </div>
          <div className="controls">
            <button type="button" className="btn" onClick={() => setPhase('listening')}>
              <Icon name="play" /> Bắt đầu phần Nghe
            </button>
          </div>
        </div>
      </div>
    );
  }

  const done = (sec) => answeredCount(test, answers, sec);

  if (phase === 'result') {
    const [l, r, w] = [result.listening, result.reading, result.writing];
    const wrongOf = (g) => Object.keys(g.byNo).filter((no) => !g.byNo[no]).map(Number);
    const free = sectionQuestions(test, 'writing').filter((q) => q.kind === 'free');
    const selfOk = free.filter((q) => selfMarks[q.no] === 'ok').length;
    const s3 = score300({ scores: scoresOf(test, answers), selfMarks });
    const C = 2 * Math.PI * 52;
    const bar = (
      <div className="fillblank-box quiz-done">
        {s3 && (
          <div className="result-score">
            <svg className={'result-ring' + (s3.pass ? ' pass' : '')} viewBox="0 0 120 120" role="img" aria-label={`${s3.total} trên 300 điểm`}>
              <circle cx="60" cy="60" r="52" className="rr-bg" />
              <circle cx="60" cy="60" r="52" className="rr-fg" strokeDasharray={C} strokeDashoffset={C * (1 - s3.total / 300)} transform="rotate(-90 60 60)" />
              <text x="60" y="58" textAnchor="middle" className="rr-num">{s3.total}</text>
              <text x="60" y="78" textAnchor="middle" className="rr-of">/ 300</text>
            </svg>
            <div className="result-parts">
              <div className={'result-verdict' + (s3.pass ? ' pass' : '')}>{s3.pass ? <><Icon name="celebrate" /> Đạt (từ 180 điểm)</> : `Chưa đạt · còn ${180 - s3.total} điểm nữa tới mốc 180`}</div>
              {[['listening', 'Nghe', s3.listening], ['reading', 'Đọc', s3.reading], ['writing', 'Viết', s3.writing]].map(([icon, label, v]) => (
                <div key={label} className="result-part">
                  <span><Icon name={icon} /> {label}</span>
                  <span className="bar result-bar">
                    <i style={{ width: (v ?? 0) + '%' }} />
                    <em style={{ left: '60%' }} title="Trung bình cần 60/100 mỗi phần để đạt 180" />
                  </span>
                  <b>{v ?? '—'}</b>
                </div>
              ))}
            </div>
          </div>
        )}
        <h2>
          Kết quả: {l.score + r.score} / 85 câu (Nghe + Đọc)
        </h2>
        <div className="srs-note">
          <Icon name="listening" /> Nghe: {l.score}/{TOTALS.listening} ({scaled(l.score, TOTALS.listening)}/100) · <Icon name="reading" /> Đọc: {r.score}/{TOTALS.reading} ({scaled(r.score, TOTALS.reading)}/100)
        </div>
        <div className="srs-note">
          <Icon name="writing" /> Viết: câu 86–95 đúng {w.score}/{TOTALS.writing} · câu 96–100 tự đối chiếu với câu mẫu bên dưới ({selfOk}/{free.length} câu bạn tự chấm đúng)
        </div>
        {[l, r, w].map((g, i) =>
          wrongOf(g).length ? (
            <div key={i} className="quiz-wrong">
              <div className="quiz-label">Câu sai phần {SECTION_NAME[TABS[i]]} (đã đánh dấu “cần ôn”)</div>
              <div className="question-grid">
                {wrongOf(g).map((no) => (
                  <button key={no} type="button" className="q-num wrong" onClick={() => jump(no)}>
                    {no}
                  </button>
                ))}
              </div>
            </div>
          ) : null
        )}
        {reviewing && attempt.mode === 'study' && <div className="srs-note">Bài ôn tập: câu chưa làm được tính là sai.</div>}
        <div className="controls">
          {reviewing ? (
            <Link to={`/exam/${test.test}/real`} className="btn">
              <Icon name="retry" /> Thi lại đề này
            </Link>
          ) : (
            <button type="button" className="btn" onClick={reset}>
              <Icon name="retry" /> Thi lại đề này
            </button>
          )}
          <button type="button" className="btn secondary" onClick={() => jump(1)}>
            <Icon name="search" /> Xem lại bài
          </button>
          <Link to="/mistakes" className="btn secondary">
            <Icon name="mistakes" /> Vào sổ lỗi sai
          </Link>
          <Link to={`/exam/${test.test}/study`} className="btn secondary">
            <Icon name="grammar" /> Ôn tập đề này
          </Link>
          <Link to="/exam/history" className="btn secondary">
            <Icon name="history" /> Lịch sử
          </Link>
          <Link to="/exam" className="btn secondary">
            ← Các đề
          </Link>
        </div>
      </div>
    );
    return (
      <div className="panel">
        {top}
        {bar}
        <h2 className="quiz-label"><Icon name="listening" /> Phần Nghe</h2>
        <ListeningPaper {...paperProps} audio current={0} />
        <h2 className="quiz-label"><Icon name="reading" /> Phần Đọc</h2>
        <ReadingPaper {...paperProps} />
        <h2 className="quiz-label"><Icon name="writing" /> Phần Viết</h2>
        <WritingPaper {...writingProps} />
      </div>
    );
  }

  // ---- the exam room: one screen at a time, the question board beside it
  const scr = flat[at] || flat[0];
  const only = new Set(scr.nos);
  const lastNo = scr.nos[scr.nos.length - 1];
  const prev = !locked && at > 0 && canOpen(flat[at - 1].sec) ? at - 1 : -1;
  const next = !locked && at < flat.length - 1 && canOpen(flat[at + 1].sec) ? at + 1 : -1;
  const flagged = scr.nos.some((no) => flags[no]);
  const toggleFlag = () => setFlags((f) => ({ ...f, ...Object.fromEntries(scr.nos.map((no) => [no, !flagged])) }));
  const board = <ExamNav test={test} answers={answers} flags={flags} current={scr.nos} open={(sec) => canOpen(sec) && !locked} stateOf={stateOf} onGo={(no) => goNo(no)} />;

  let action = null;
  if (real && phase === 'listening') {
    action = (
      <button type="button" className="er-action" onClick={() => window.confirm('Bỏ qua phần Nghe còn lại và sang phần Đọc?') && setPhase('reading')}>
        Bỏ qua phần Nghe
      </button>
    );
  } else if (real && phase === 'reading') {
    action = (
      <button type="button" className="er-action" onClick={() => (done('reading') === TOTALS.reading || window.confirm(`Mới trả lời ${done('reading')}/40 câu phần Đọc. Sang phần Viết?`)) && setPhase('writing')}>
        Sang phần Viết →
      </button>
    );
  } else if (real && phase === 'writing') {
    action = (
      <button type="button" className="er-action" onClick={() => {
          const blank = 100 - done('listening') - done('reading') - done('writing');
          if (!blank || window.confirm(`Còn ${blank} câu chưa làm (Viết: ${COUNT.writing - done('writing')}). Nộp bài?`)) finish();
        }}>
        Nộp bài
      </button>
    );
  }

  return (
    <div className={'exam-room' + (real ? ' real' : '')}>
      <div className="er-top">
        <Link
          to="/exam"
          className="er-exit"
          aria-label="Thoát phòng thi"
          title="Thoát phòng thi"
          onClick={(e) => real && !window.confirm('Thoát khỏi bài thi? Bài đang làm sẽ không được lưu.') && e.preventDefault()}
        >
          <Icon name="close" />
        </Link>
        <div className="er-title">
          <b>{testName(test)}</b>
          <span>
            {real ? 'Thi thật' : 'Ôn tập'} · Phần {SECTION_NAME[scr.sec]} · câu {scr.nos[0]}
            {lastNo !== scr.nos[0] ? '–' + lastNo : ''}/100
          </span>
        </div>
        <span className="er-spacer" />
        {real && phase !== 'listening' && <span className={'er-timer' + ((phase === 'reading' ? left : leftW) < 300 ? ' low' : '')}><Icon name="time" /> {mmss(phase === 'reading' ? left : leftW)}</span>}
        {real && phase === 'listening' && <span className="er-stat">Đã trả lời {done('listening')}/45</span>}
        {!real && (
          <span className="er-stat">
            Đã làm {studyDone}/100 · Đúng {studyRight}
          </span>
        )}
        {action}
      </div>
      <div className="er-body">
        <div className="er-main">
          {real && phase === 'listening' && (
            <div className="card er-audio">
              <ExamAudio test={test} onNow={setNowQ} onEnd={() => setPhase('reading')} />
            </div>
          )}
          <div className="card er-paper" key={at}>
            {scr.sec === 'listening' && <ListeningPaper {...paperProps} only={only} audio={!real} current={real ? nowQ : 0} />}
            {scr.sec === 'reading' && <ReadingPaper {...paperProps} only={only} />}
            {scr.sec === 'writing' && <WritingPaper {...writingProps} only={only} />}
          </div>
          <div className="er-foot">
            <button type="button" className="btn secondary" disabled={prev < 0} onClick={() => go(prev)}>
              ← <span className="er-lbl">Câu trước</span>
            </button>
            <button type="button" className={'btn secondary' + (flagged ? ' flagged' : '')} onClick={toggleFlag} aria-pressed={flagged}>
              <Icon name="flag" /> <span className="er-lbl">{flagged ? 'Bỏ đánh dấu' : 'Đánh dấu'}</span>
            </button>
            {!wide && (
              <button type="button" className="btn secondary er-board-btn" onClick={() => setBoardOpen(true)}>
                <Icon name="menu" /> {scr.nos[0]}/100
              </button>
            )}
            <span className="er-spacer" />
            <button type="button" className="btn" disabled={next < 0} onClick={() => go(next)}>
              <span className="er-lbl">Câu sau</span> →
            </button>
          </div>
        </div>
        {wide ? (
          <aside className="card er-side">{board}</aside>
        ) : (
          <Sheet open={boardOpen} onClose={closeBoard} title="Bảng số câu">
            {board}
          </Sheet>
        )}
      </div>
    </div>
  );
}

// A new attempt (practice or real exam) of a test, or a saved one (`attemptId`) looked at again.
export default function ExamRunPage({ test, mode, attemptId }) {
  if (!attemptId) return <ExamRun test={test} mode={mode} />;
  const attempt = getAttempt(attemptId);
  if (!attempt || attempt.legacy || !testByNo(attempt.test)) {
    return (
      <div className="panel">
        <div className="exercise-top">
          <Link to="/exam/history" className="link-btn">
            ← Lịch sử
          </Link>
        </div>
        <div className="rd-note">{attempt && attempt.legacy ? 'Lần làm này được lưu từ phiên bản cũ nên chỉ có điểm, không có đáp án từng câu để xem lại.' : 'Không tìm thấy bài làm này (có thể đã bị xoá hoặc lưu ở trình duyệt khác).'}</div>
      </div>
    );
  }
  return <ExamRun test={attempt.test} mode={attempt.mode} attempt={attempt} />;
}
