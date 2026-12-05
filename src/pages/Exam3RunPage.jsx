import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { useRunXp } from '../hooks/useProgress.js';
import {
  ESSAY_MIN, LETTERS, PART3_NAME, SECTION3_ZH, blocks3, clearDraft3, examKey3, gradePart3, hanCount3, history3, isAnswered3, loadDraft3, mmss3,
  partCount3, partHint3, partMinutes3, partPass3, partSections3, parts3, recordAttempt3, remarkAttempt3, saveDraft3, test3ByNo,
} from '../exam3.js';
import { Link, navigate, useSearch } from '../router.jsx';
import Icon from '../components/Icon.jsx';

const SECTION_ICON = { listening: 'listening', reading: 'book', writing: 'pencil' };
const SECTION_LABEL = { listening: 'Nghe hiểu', reading: 'Đọc hiểu', writing: 'Viết' };
const PART_ZH = ['', '第一部分', '第二部分', '第三部分'];

// Listening audio: the passage (when the question has one) and then the question, played from the site.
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

function Options({ q, value, onPick, showKey }) {
  return (
    <div className="room-opts">
      {q.options.map((o, i) => {
        let cls = 'room-opt';
        if (showKey) {
          if (i === q.answer) cls += ' correct';
          else if (i === value) cls += ' wrong';
        } else if (i === value) cls += ' sel';
        return (
          <button key={i} type="button" className={cls} onClick={() => onPick(i)}>
            <span className="room-key">{LETTERS[i]}</span>
            <span className="han">{o}</span>
          </button>
        );
      })}
    </div>
  );
}

const Num = ({ q, ok, show }) => (
  <span className={'room-no' + (show ? (ok ? ' ok' : ' bad') : '')}>
    {q.no}
  </span>
);

function Listening({ q, a, onPick, show, ok }) {
  return (
    <section className="room-q" id={'q' + q.no}>
      <div className="room-q-head">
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
    <section className="room-q" id={'q' + q.no}>
      <div className="room-q-head">
        <Num q={q} ok={ok} show={show} />
        <p className="room-text han">{q.text}</p>
      </div>
      <Options q={q} value={a} onPick={onPick} showKey={show} />
      {show && <p className="e3-explain">{q.explain}</p>}
    </section>
  );
}

// A word bank shared by several blanks (reading part 1: a sentence each; part 3: a passage with numbered blanks).
function Match({ qs, answers, setAnswer, show, grade }) {
  const first = qs[0];
  return (
    <>
      <div className="room-bank han">
        {first.words.map((w, i) => (
          <span key={i} className="room-bank-word">
            <span className="room-key">{LETTERS[i]}</span> {w}
          </span>
        ))}
      </div>
      {first.passage && <p className="room-passage han">{first.passage}</p>}
      {qs.map((q) => (
        <section key={q.no} className="room-q" id={'q' + q.no}>
          <div className="room-q-head">
            <Num q={q} ok={grade.byNo[q.no]} show={show} />
            {q.text && <p className="room-text han">{q.text}</p>}
          </div>
          <div className="room-letters">
            {first.words.map((w, i) => {
              let cls = 'room-letter';
              if (show) {
                if (i === q.answer) cls += ' correct';
                else if (i === answers[q.no]) cls += ' wrong';
              } else if (i === answers[q.no]) cls += ' sel';
              return (
                <button key={i} type="button" className={cls} onClick={() => setAnswer(q.no, i)} aria-label={'Chọn ' + LETTERS[i]}>
                  {LETTERS[i]}
                </button>
              );
            })}
          </div>
          {show && <p className="e3-explain">{q.explain}</p>}
        </section>
      ))}
    </>
  );
}

function Writing({ q, text, setText, mark, setMark, open, setOpen, locked }) {
  const n = hanCount3(text);
  return (
    <section className="room-q" id={'q' + q.no}>
      <div className="room-q-head">
        <span className="room-no">{q.no}</span>
        <p className="room-text han">{q.kind === 'sentence' ? <>Dùng từ <b>{q.prompt}</b> viết một câu theo ảnh</> : q.prompt}</p>
      </div>
      {q.image && <img className="e3-img" src={q.image} alt={'Ảnh gợi ý cho từ ' + q.prompt} loading="lazy" />}
      <textarea
        className="e3-write han"
        rows={q.kind === 'essay' ? 9 : 2}
        value={text}
        readOnly={locked}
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
          <div className="room-selfmark">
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

// How the room opens: a handed-in run to look at again (?review=<at>), the draft the test page wrote (or one
// left half way), a question linked from the notebook of mistakes (#q58: its latest run, else practice with
// instant grading), or nothing (back to the test page).
function opening(no, part, search) {
  const at = Number(new URLSearchParams(search).get('review'));
  const runs = history3(no).filter((h) => h.part === part);
  if (at) {
    const h = runs.find((x) => x.at === at);
    if (h) return { kind: 'review', run: h };
  }
  const draft = loadDraft3(no);
  if (draft && draft.part === part) return { kind: 'draft', draft };
  const m = /^#q(\d+)$/.exec(window.location.hash);
  if (m) {
    const jump = Number(m[1]);
    const h = runs.find((x) => (x.answers && x.answers[jump] !== undefined) || (x.texts && x.texts[jump]));
    return h ? { kind: 'review', run: h, jump } : { kind: 'practice', jump };
  }
  return { kind: 'none' };
}

// The exam room for one HSK 4 (3.0) test, the whole of it or one section ("part"). Full screen: a bar with the
// test, the clock in the middle and "Nộp bài" / "Thoát"; on the left the parts (第一部分 …) and every question
// number; on the right one part at a time. "Thi thật" runs one clock for the run and hands in by itself when it
// runs out; "Ôn tập" has no clock and can grade each answer as it is picked. Handing in grades the run, keeps it
// in the test's history, marks the wrong questions "needs review" and records the XP. Writing is marked by the
// learner against the sample, also after handing in. A run left half way carries on after a reload.
export default function Exam3RunPage({ test: no, part }) {
  const { marks, progress } = useApp();
  const test = test3ByNo(no);
  const search = useSearch();
  const open0 = useMemo(() => opening(no, part, search), [no, part]); // eslint-disable-line react-hooks/exhaustive-deps
  const run0 = open0.run;
  const draft0 = open0.draft;

  const sections = partSections3(part);
  const partList = useMemo(() => parts3(test, sections), [test, part]); // eslint-disable-line react-hooks/exhaustive-deps
  const [mode] = useState(run0 ? run0.mode : draft0 ? draft0.mode : 'study');
  const [answers, setAnswers] = useState((run0 || draft0 || {}).answers || {});
  const [marks3, setMarks3] = useState((run0 || draft0 || {}).marks || {});
  const [texts, setTexts] = useState((run0 || draft0 || {}).texts || {});
  const [endAt] = useState(draft0 && draft0.endAt ? draft0.endAt : 0);
  const [reviewAt, setReviewAt] = useState(run0 ? run0.at : null);
  const [instant, setInstant] = useState(open0.kind === 'practice');
  const [cur, setCur] = useState(() => {
    const i = open0.jump ? partList.findIndex((p) => p.nos.includes(open0.jump)) : 0;
    return i < 0 ? 0 : i;
  });
  const [openSample, setOpenSample] = useState({});
  const [now, setNow] = useState(Date.now());
  const xp = useRunXp(progress, mode === 'real' && part === 'full' ? 'exam-real' : 'exam');
  const scored = useRef(new Set(run0 ? Object.keys(run0.answers || {}).map(Number) : []));

  const done = reviewAt !== null;
  const show = done || (mode === 'study' && instant);
  const grade = useMemo(() => gradePart3(test, part, answers, marks3), [test, part, answers, marks3]);
  const left = mode === 'real' && endAt && !done ? Math.max(0, Math.ceil((endAt - now) / 1000)) : null;
  const allQs = useMemo(() => sections.flatMap((s) => test[s].map((q) => ({ q, s }))), [test, part]); // eslint-disable-line react-hooks/exhaustive-deps
  const isDone = ({ q, s }) => isAnswered3(q, s === 'writing' ? texts[q.no] : answers[q.no], s);
  const answered = allQs.filter(isDone).length;
  const markWrong = (n) => marks.getMark(examKey3(test.test, n)) !== 'r' && marks.setMark(examKey3(test.test, n), 'r');

  // nothing to open: back to the test page to choose a section
  useEffect(() => {
    if (open0.kind === 'none') navigate(`/exam3/${no}`, { replace: true });
  }, [open0.kind, no]);

  const setAnswer = (n, i) => {
    if (done) return;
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
    const next = { ...marks3, [n]: v };
    setMarks3(next);
    if (v === 'no') markWrong(n);
    if (done) remarkAttempt3(test, reviewAt, next);
  };

  const submit = () => {
    if (done) return;
    const g = gradePart3(test, part, answers, marks3);
    for (const s of sections) {
      if (s === 'writing') continue;
      for (const q of test[s]) {
        if (!g[s].byNo[q.no]) markWrong(q.no);
        if (!scored.current.has(q.no)) {
          scored.current.add(q.no);
          xp.answer(g[s].byNo[q.no]);
        }
      }
    }
    if (sections.includes('writing')) for (const q of test.writing) if (marks3[q.no] === 'no') markWrong(q.no);
    const entry = recordAttempt3(test, { part, mode, answers, marks: marks3, texts }, g);
    clearDraft3(no);
    xp.finish(mode === 'real' && part === 'full' ? { score300: g.total } : {});
    setReviewAt(entry.at);
    setCur(0);
    window.scrollTo({ top: 0 });
  };
  const submitRef = useRef(submit);
  submitRef.current = submit;

  // keep the run going across a reload
  useEffect(() => {
    if (!done && open0.kind !== 'none' && open0.kind !== 'review') saveDraft3(no, { mode, part, answers, marks: marks3, texts, endAt });
  }, [no, mode, part, done, answers, marks3, texts, endAt, open0.kind]);
  // the clock
  useEffect(() => {
    if (mode !== 'real' || done) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [mode, done]);
  useEffect(() => {
    if (left === 0) submitRef.current();
  }, [left]);
  // a question linked from the notebook: scroll to it once its part shows
  useEffect(() => {
    if (open0.jump) setTimeout(() => document.getElementById('q' + open0.jump)?.scrollIntoView({ block: 'center' }), 80);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (open0.kind === 'none') return null;

  const goto = (i, no2) => {
    setCur(i);
    if (no2) setTimeout(() => document.getElementById('q' + no2)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 30);
    else window.scrollTo({ top: 0 });
  };
  const p = partList[cur];
  const sec = p.section;
  const blocks = blocks3(test, sec).filter((b) => p.nos.includes(b[0].no));
  const gradeOf = (q, s) => grade[s].byNo[q.no];
  const numState = ({ q, s }) => {
    if (show && s !== 'writing' && (done || answers[q.no] !== undefined)) return gradeOf(q, s) ? ' ok' : ' bad';
    if (done && s === 'writing') return marks3[q.no] === 'ok' ? ' ok' : marks3[q.no] === 'no' ? ' bad' : '';
    return isDone({ q, s }) ? ' on' : '';
  };

  return (
    <div className="room">
      <header className="room-bar">
        <div className="room-bar-left">
          <span className="room-badge">HSK 4</span>
          <span className="room-title">
            Đề {test.test} · {PART3_NAME[part]}
          </span>
          <span className="room-count">
            {answered}/{allQs.length} câu
          </span>
        </div>
        <div className={'room-clock' + (left !== null && left < 300 ? ' low' : '')}>
          {done ? (
            <>
              <Icon name="history" /> Xem lại
            </>
          ) : left !== null ? (
            <>
              <Icon name="hourglass" /> {mmss3(left)}
            </>
          ) : (
            <>
              <Icon name="grammar" /> Ôn tập
            </>
          )}
        </div>
        <div className="room-bar-right">
          {!done && (
            <button type="button" className="btn small" onClick={submit}>
              <Icon name="flag" /> Nộp bài
            </button>
          )}
          <Link to={`/exam3/${no}`} className="btn secondary small">
            <Icon name="exit" /> Thoát
          </Link>
        </div>
      </header>

      <div className="room-body">
        <aside className="room-side">
          <div className="room-label">Phần thi</div>
          <div className="room-parts">
            {partList.map((x, i) => {
              const n = x.nos.filter((k) => allQs.some((o) => o.q.no === k && isDone(o))).length;
              return (
                <button key={x.section + x.part} type="button" className={'room-part' + (i === cur ? ' active' : '')} onClick={() => goto(i)}>
                  <b>
                    {SECTION_LABEL[x.section]} · Phần {x.part}
                  </b>
                  <span>
                    Câu {x.from}
                    {x.to !== x.from ? `–${x.to}` : ''} · {n}/{x.nos.length}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="room-label">
            {answered}/{allQs.length} câu
          </div>
          <div className="room-grid">
            {allQs.map((o) => (
              <button
                key={o.q.no}
                type="button"
                className={'room-num' + numState(o) + (p.nos.includes(o.q.no) ? ' here' : '')}
                onClick={() => goto(partList.findIndex((x) => x.nos.includes(o.q.no)), o.q.no)}
              >
                {o.q.no}
              </button>
            ))}
          </div>
          {!done && mode === 'study' && (
            <label className="room-instant">
              <input type="checkbox" checked={instant} onChange={(e) => setInstant(e.target.checked)} /> Chấm ngay khi chọn
            </label>
          )}
        </aside>

        <main className="room-main">
          {done && (
            <div className={'room-result' + (grade.pass ? ' pass' : '')} role="status">
              <div className="room-result-top">
                <div>
                  <div className="room-result-score">
                    {grade.total}
                    <span>/{grade.max}</span>
                  </div>
                  <div className="room-result-verdict">{grade.pass ? 'Đạt' : `Chưa đạt · cần ${partPass3(part)}`}</div>
                </div>
                <div className="room-result-secs">
                  {sections.map((s) => (
                    <span key={s} className="room-result-sec">
                      <Icon name={SECTION_ICON[s]} /> {SECTION_LABEL[s]} <b>{grade[s].score}</b>/100
                    </span>
                  ))}
                </div>
              </div>
              <p className="room-note">
                {sections.includes('writing') ? 'Điểm Viết theo phần bạn tự đánh dấu “Đạt” so với bài mẫu (đánh dấu sau khi nộp vẫn được tính). ' : ''}
                Câu sai đã vào Sổ lỗi sai. Chọn từng phần bên trái để xem đáp án và lời giải.
              </p>
              <div className="room-result-actions">
                <Link to={`/exam3/${no}`} className="btn">
                  Làm lại / chọn phần khác
                </Link>
              </div>
            </div>
          )}
          {!done && draft0 && (draft0.answers && Object.keys(draft0.answers).length > 0) && <p className="room-note">Đã khôi phục bài bạn làm dở.</p>}

          <div className="room-sec-head">
            <span className="room-sec-icon">
              <Icon name={SECTION_ICON[sec]} />
            </span>
            <h1>
              {SECTION_LABEL[sec]} <span className="han">{SECTION3_ZH[sec]}</span>
            </h1>
            <span className="room-sec-meta">
              {partCount3(test, sec)} câu · {partMinutes3(test, sec)} phút
            </span>
          </div>
          <div className="room-part-head">
            <h2>
              Phần {p.part} <span className="han">{PART_ZH[p.part]}</span>
            </h2>
            <span className="room-part-range">
              Câu {p.from}
              {p.to !== p.from ? `–${p.to}` : ''}
            </span>
          </div>
          <p className="room-hint">{partHint3(sec, p.part, blocks[0][0].kind)}</p>
          {sec === 'writing' && !done && <p className="room-note">Viết xong bấm “Xem bài mẫu” để tự so sánh và đánh dấu. Điểm Viết chỉ tính khi bạn đánh dấu “Đạt”.</p>}

          {blocks.map((b) => {
            const q = b[0];
            if (sec === 'listening') return <Listening key={q.no} q={q} a={answers[q.no]} onPick={(i) => setAnswer(q.no, i)} show={show} ok={gradeOf(q, sec)} />;
            if (sec === 'writing')
              return (
                <Writing
                  key={q.no}
                  q={q}
                  text={texts[q.no] || ''}
                  setText={(n, v) => setTexts((t) => ({ ...t, [n]: v }))}
                  mark={marks3[q.no]}
                  setMark={setMark}
                  open={!!openSample[q.no]}
                  setOpen={(n) => setOpenSample((o) => ({ ...o, [n]: !o[n] }))}
                  locked={done}
                />
              );
            if (q.kind === 'match') return <Match key={q.no} qs={b} answers={answers} setAnswer={setAnswer} show={show} grade={grade.reading} />;
            return <Choice key={q.no} q={q} a={answers[q.no]} onPick={(i) => setAnswer(q.no, i)} show={show} ok={gradeOf(q, sec)} />;
          })}

          <div className="room-foot">
            {cur > 0 ? (
              <button type="button" className="btn secondary" onClick={() => goto(cur - 1)}>
                <Icon name="back" /> {SECTION_LABEL[partList[cur - 1].section]} · Phần {partList[cur - 1].part}
              </button>
            ) : (
              <span />
            )}
            {cur < partList.length - 1 ? (
              <button type="button" className="btn secondary" onClick={() => goto(cur + 1)}>
                {SECTION_LABEL[partList[cur + 1].section]} · Phần {partList[cur + 1].part} <Icon name="forward" />
              </button>
            ) : (
              !done && (
                <button type="button" className="btn" onClick={submit}>
                  <Icon name="flag" /> Nộp bài ({answered}/{allQs.length} câu)
                </button>
              )
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
