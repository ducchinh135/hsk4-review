import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { useRunXp } from '../hooks/useProgress.js';
import { ESSAY_MIN, LETTERS, PASS3, SECTIONS3, SECTION3_NAME, blocks3, clearDraft3, examKey3, gradeTest3, hanCount3, isAnswered3, loadDraft3, loadResult3, minutes3, mmss3, saveDraft3, saveResult3, sectionOf3, test3ByNo } from '../exam3.js';
import { Link } from '../router.jsx';
import Icon from '../components/Icon.jsx';

// Listening audio: the passage (when the question has one) and then the question, played from the source's server.
function Clips({ q }) {
  return (
    <div className="e3-clips">
      {q.passageAudio && (
        <label className="e3-clip">
          Đoạn nghe
          <audio controls preload="none" src={q.passageAudio} />
        </label>
      )}
      <label className="e3-clip">
        {q.passageAudio ? 'Câu hỏi' : 'Nghe'}
        <audio controls preload="none" src={q.audio} />
      </label>
    </div>
  );
}

function Options({ q, value, onPick, showKey, opts = q.options, text = true }) {
  return (
    <div className="lp-choices e3-opts">
      {opts.map((o, i) => {
        let cls = 'fb-opt text' + (text ? '' : ' short');
        if (showKey) {
          if (i === q.answer) cls += ' correct';
          else if (i === value) cls += ' wrong';
        } else if (i === value) cls += ' sel';
        return (
          <button key={i} type="button" className={cls} onClick={() => onPick(i)}>
            <span className="lp-letter">{LETTERS[i]}.</span> {o}
          </button>
        );
      })}
    </div>
  );
}

const Num = ({ q, ok, show }) => (
  <span className={'e3-no' + (show ? (ok ? ' ok' : ' bad') : '')}>
    {q.no}
    {show ? (ok ? <> <Icon name="check" /></> : <> <Icon name="wrong" /></>) : ''}
  </span>
);

function Listening({ q, a, onPick, show, ok }) {
  return (
    <section className="e3-q" id={'q' + q.no}>
      <div className="e3-head">
        <Num q={q} ok={ok} show={show} />
        <Clips q={q} />
      </div>
      <Options q={q} value={a} onPick={onPick} showKey={show} />
      {show && <pre className="e3-explain">{q.transcript}</pre>}
    </section>
  );
}

function Choice({ q, a, onPick, show, ok }) {
  return (
    <section className="e3-q" id={'q' + q.no}>
      <div className="e3-head">
        <Num q={q} ok={ok} show={show} />
      </div>
      <p className="e3-text han">{q.text}</p>
      <Options q={q} value={a} onPick={onPick} showKey={show} />
      {show && <p className="e3-explain">{q.explain}</p>}
    </section>
  );
}

// A word bank shared by several blanks (reading part 1: a sentence each; part 3: a passage with numbered blanks).
function Match({ qs, answers, setAnswer, show, grade }) {
  const first = qs[0];
  return (
    <section className="e3-q e3-match" id={'g' + first.no}>
      <div className="e3-bank han">
        {first.words.map((w, i) => (
          <span key={i} className="e3-word">
            <b>{LETTERS[i]}</b> {w}
          </span>
        ))}
      </div>
      {first.passage && <p className="e3-text han e3-passage">{first.passage}</p>}
      {qs.map((q) => (
        <div key={q.no} className="e3-blank" id={'q' + q.no}>
          <div className="e3-head">
            <Num q={q} ok={grade.byNo[q.no]} show={show} />
            {q.text && <span className="e3-text han">{q.text}</span>}
          </div>
          <div className="e3-letters">
            {first.words.map((w, i) => {
              let cls = 'chip e3-letter';
              if (show) {
                if (i === q.answer) cls += ' ok';
                else if (i === answers[q.no]) cls += ' bad';
              } else if (i === answers[q.no]) cls += ' active';
              return (
                <button key={i} type="button" className={cls} onClick={() => setAnswer(q.no, i)} aria-label={'Chọn ' + LETTERS[i]}>
                  {LETTERS[i]}
                </button>
              );
            })}
          </div>
          {show && <p className="e3-explain">{q.explain}</p>}
        </div>
      ))}
    </section>
  );
}

function Writing({ q, text, setText, mark, setMark, open, setOpen }) {
  const n = hanCount3(text);
  return (
    <section className="e3-q" id={'q' + q.no}>
      <div className="e3-head">
        <span className="e3-no">{q.no}</span>
        <span className="e3-text han">{q.kind === 'sentence' ? <>Dùng từ <b>{q.prompt}</b> viết một câu theo ảnh</> : q.prompt}</span>
      </div>
      {q.image && <img className="e3-img" src={q.image} alt={'Ảnh gợi ý cho từ ' + q.prompt} loading="lazy" />}
      <textarea
        className="e3-write han"
        rows={q.kind === 'essay' ? 9 : 2}
        value={text}
        onChange={(e) => setText(q.no, e.target.value)}
        placeholder={q.kind === 'essay' ? 'Viết bài ở đây…' : '写一个句子…'}
      />
      {q.kind === 'essay' && <div className={'e3-count' + (n >= ESSAY_MIN ? ' ok' : '')}>{n}/{ESSAY_MIN} chữ Hán</div>}
      <button type="button" className="link-btn" onClick={() => setOpen(q.no)}>
        {open ? 'Ẩn bài mẫu' : 'Xem bài mẫu'}
      </button>
      {open && (
        <div className="e3-sample">
          <p className="han">{q.sample}</p>
          <div className="e3-letters">
            <span>Bài của bạn:</span>
            {[['ok', <>Đạt <Icon name="check" /></>], ['no', 'Chưa đạt']].map(([k, l]) => (
              <button key={k} type="button" className={'chip' + (mark === k ? ' active' : '')} onClick={() => setMark(q.no, k)}>
                {l}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

// One whole HSK 4 (3.0) test, a section at a time. Two ways to take it: "Ôn tập" (with "Chấm ngay" the answer and
// explanation show as you pick) and "Thi thật" (one 75-minute clock for the whole test, nothing graded until the
// end, handed in on its own when time runs out). "Nộp bài" grades everything, keeps the score, marks the wrong
// questions "needs review" in the notebook and records the XP. The writing section is marked by the learner
// against the sample (also after handing in). A test left half way is kept and carried on after a reload.
export default function Exam3RunPage({ test: no }) {
  const { marks, progress } = useApp();
  const test = test3ByNo(no);
  const prev = useMemo(() => loadResult3(no), [no]);
  const draft0 = useMemo(() => loadDraft3(no), [no]);
  const [jump] = useState(() => {
    const m = /^#q(\d+)$/.exec(window.location.hash);
    return m ? Number(m[1]) : null;
  });
  const [mode, setMode] = useState(draft0 ? draft0.mode : null); // null: not started
  const [section, setSection] = useState('listening');
  const [answers, setAnswers] = useState(draft0 ? draft0.answers || {} : {});
  const [marks3, setMarks3] = useState(draft0 ? draft0.marks || {} : {});
  const [texts, setTexts] = useState(draft0 ? draft0.texts || {} : {});
  const [open, setOpen] = useState({});
  const [instant, setInstant] = useState(false);
  const [endAt, setEndAt] = useState(draft0 && draft0.endAt ? draft0.endAt : 0);
  const [now, setNow] = useState(Date.now());
  const [done, setDone] = useState(false);
  const xp = useRunXp(progress, mode === 'real' ? 'exam-real' : 'exam');
  const scored = useRef(new Set());

  const grade = useMemo(() => gradeTest3(test, answers, marks3), [test, answers, marks3]);
  const review = done;
  const show = review || (mode === 'study' && instant);
  const left = mode === 'real' && endAt ? Math.max(0, Math.ceil((endAt - now) / 1000)) : null;
  const markWrong = (n) => marks.getMark(examKey3(test.test, n)) !== 'r' && marks.setMark(examKey3(test.test, n), 'r');

  const setAnswer = (n, i) => {
    if (review || mode === null) return;
    if (show && answers[n] !== undefined) return; // graded as soon as picked: the answer stays
    setAnswers((a) => ({ ...a, [n]: i }));
    if (mode === 'study' && instant && !scored.current.has(n)) {
      const q = [...test.listening, ...test.reading].find((x) => x.no === n);
      scored.current.add(n);
      xp.answer(i === q.answer);
      if (i !== q.answer) markWrong(n);
    }
  };
  const setMark = (n, v) => {
    setMarks3((m) => ({ ...m, [n]: v }));
    if (v === 'no') markWrong(n);
  };
  const count = (s) => test[s].filter((q) => isAnswered3(q, s === 'writing' ? texts[q.no] : answers[q.no], s)).length;

  const submit = () => {
    if (done) return;
    const g = gradeTest3(test, answers, marks3);
    for (const s of ['listening', 'reading']) {
      for (const q of test[s]) {
        if (!g[s].byNo[q.no]) markWrong(q.no);
        if (!scored.current.has(q.no)) {
          scored.current.add(q.no);
          xp.answer(g[s].byNo[q.no]);
        }
      }
    }
    for (const q of test.writing) if (marks3[q.no] === 'no') markWrong(q.no);
    saveResult3(no, { answers, marks: marks3, texts, real: mode === 'real' }, g);
    clearDraft3(no);
    xp.finish(mode === 'real' ? { score300: g.total } : {});
    setDone(true);
    window.scrollTo({ top: 0 });
  };
  const submitRef = useRef(submit);
  submitRef.current = submit;

  const start = (m) => {
    setMode(m);
    setNow(Date.now());
    if (m === 'real') setEndAt(Date.now() + minutes3(test) * 60000);
    window.scrollTo({ top: 0 });
  };
  // the last handed-in attempt, looked at again with the answers
  const reviewPrev = () => {
    setAnswers(prev.answers || {});
    setMarks3(prev.marks || {});
    setTexts(prev.texts || {});
    scored.current = new Set(Object.keys(prev.answers || {}).map(Number)); // no XP twice
    setMode('study');
    setDone(true);
  };
  const again = () => {
    xp.reset();
    scored.current = new Set();
    clearDraft3(no);
    setAnswers({});
    setMarks3({});
    setTexts({});
    setOpen({});
    setEndAt(0);
    setMode(null);
    setDone(false);
    setSection('listening');
    window.scrollTo({ top: 0 });
  };

  // keep the test going across a reload
  useEffect(() => {
    if (mode && !done) saveDraft3(no, { mode, answers, marks: marks3, texts, endAt });
  }, [no, mode, done, answers, marks3, texts, endAt]);
  // a self-mark of the writing after handing in changes the score that is kept
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (done) saveResult3(no, { answers, marks: marks3, texts }, gradeTest3(test, answers, marks3));
  }, [marks3]); // eslint-disable-line react-hooks/exhaustive-deps
  // the clock
  useEffect(() => {
    if (mode !== 'real' || done) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [mode, done]);
  useEffect(() => {
    if (mode === 'real' && !done && endAt && left === 0) submitRef.current();
  }, [mode, done, endAt, left]);
  // a link from the notebook of mistakes (#q58): open the question, in the last attempt when there is one
  const jumped = useRef(false);
  useEffect(() => {
    if (!jump || jumped.current) return;
    if (mode === null) {
      if (prev && prev.answers) reviewPrev();
      else {
        setMode('study');
        setInstant(true);
      }
      return;
    }
    const s = sectionOf3(test, jump);
    if (!s) return;
    jumped.current = true;
    setSection(s);
    setTimeout(() => document.getElementById('q' + jump)?.scrollIntoView({ block: 'center' }), 60);
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  if (mode === null) {
    return (
      <div className="e3-run">
        <div className="e3-bar">
          <Link to="/exam3" className="btn secondary small">
            ← Các đề 3.0
          </Link>
          <h2>HSK 4 · 3.0 — Đề {test.test}</h2>
        </div>
        <div className="e3-start">
          <p className="e3-note">70 câu: Nghe 32 · Đọc 32 · Viết 6. Mỗi phần 100 điểm, đạt từ {PASS3}/300.</p>
          <div className="e3-modes">
            <button type="button" className="e3-mode" onClick={() => start('study')}>
              <b><Icon name="grammar" /> Ôn tập</b>
              <span>Không giới hạn giờ, có thể bật “Chấm ngay” để thấy đáp án và giải thích khi chọn.</span>
            </button>
            <button type="button" className="e3-mode" onClick={() => start('real')}>
              <b><Icon name="time" /> Thi thật · {minutes3(test)} phút</b>
              <span>Một đồng hồ cho cả bài, không chấm đến khi nộp. Hết giờ bài tự nộp.</span>
            </button>
          </div>
          {prev && (
            <p className="e3-note">
              Lần làm gần nhất: {prev.total}/300 (tốt nhất {prev.best}).{' '}
              {prev.answers && (
                <button type="button" className="link-btn" onClick={reviewPrev}>
                  Xem lại bài đó
                </button>
              )}
            </p>
          )}
        </div>
      </div>
    );
  }

  const blocks = blocks3(test, section);
  return (
    <div className="e3-run">
      <div className="e3-bar">
        <Link to="/exam3" className="btn secondary small">
          ← Các đề 3.0
        </Link>
        <h2>HSK 4 · 3.0 — Đề {test.test}</h2>
        {left !== null && !review && <span className={'e3-timer' + (left < 300 ? ' low' : '')}><Icon name="time" /> {mmss3(left)}</span>}
      </div>

      {review && (
        <div className="e3-result" role="status">
          <div className={'e3-total' + (grade.pass ? ' pass' : '')}>
            {grade.total}/300 · {grade.pass ? 'Đạt' : `Chưa đạt (cần ${PASS3})`}
          </div>
          <div className="e3-scores">
            {SECTIONS3.map((s) => (
              <span key={s}>
                {SECTION3_NAME[s]} <b>{grade[s].score}</b>/{grade[s].total}
              </span>
            ))}
          </div>
          <p className="e3-note">Điểm Viết lấy theo phần bạn tự đánh dấu “Đạt” so với bài mẫu (đánh dấu sau khi nộp vẫn được tính). Câu sai đã vào Sổ lỗi sai. Bấm tab từng phần để xem đáp án.</p>
          <button type="button" className="btn" onClick={again}>
            Làm lại
          </button>
        </div>
      )}
      {!review && draft0 && <p className="e3-note">Đã khôi phục bài bạn làm dở.</p>}

      <div className="exam-tabs" role="tablist">
        {SECTIONS3.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={section === s} className={'chip' + (section === s ? ' active' : '')} onClick={() => { setSection(s); window.scrollTo({ top: 0 }); }}>
            {SECTION3_NAME[s]} {count(s)}/{test[s].length}
          </button>
        ))}
        {!review && mode === 'study' && (
          <label className="sp-toggle">
            <input type="checkbox" checked={instant} onChange={(e) => setInstant(e.target.checked)} /> Chấm ngay
          </label>
        )}
      </div>

      {section === 'writing' && <p className="e3-note">Viết ở đây rồi bấm “Xem bài mẫu” để tự so sánh và đánh dấu. Điểm Viết chỉ tính khi bạn đánh dấu “Đạt”.</p>}

      {blocks.map((b) => {
        const q = b[0];
        if (section === 'listening') return <Listening key={q.no} q={q} a={answers[q.no]} onPick={(i) => setAnswer(q.no, i)} show={show} ok={grade.listening.byNo[q.no]} />;
        if (section === 'writing')
          return (
            <Writing
              key={q.no}
              q={q}
              text={texts[q.no] || ''}
              setText={(n, v) => setTexts((t) => ({ ...t, [n]: v }))}
              mark={marks3[q.no]}
              setMark={setMark}
              open={!!open[q.no]}
              setOpen={(n) => setOpen((o) => ({ ...o, [n]: !o[n] }))}
            />
          );
        if (q.kind === 'match') return <Match key={q.no} qs={b} answers={answers} setAnswer={setAnswer} show={show} grade={grade.reading} />;
        return <Choice key={q.no} q={q} a={answers[q.no]} onPick={(i) => setAnswer(q.no, i)} show={show} ok={grade.reading.byNo[q.no]} />;
      })}

      {!review && (
        <div className="e3-submit">
          <button type="button" className="btn" onClick={submit}>
            Nộp bài ({count('listening') + count('reading')}/64 câu Nghe và Đọc đã chọn)
          </button>
        </div>
      )}
    </div>
  );
}
