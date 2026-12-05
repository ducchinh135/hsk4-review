import { useMemo, useState } from 'react';
import { ESSAY_MIN, LETTERS, PASS3, SECTIONS3, SECTION3_NAME, blocks3, gradeTest3, hanCount3, isAnswered3, loadResult3, saveResult3, test3ByNo } from '../exam3.js';
import { Link } from '../router.jsx';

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
    {show ? (ok ? ' ✓' : ' ✗') : ''}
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
            {[['ok', 'Đạt ✓'], ['no', 'Chưa đạt']].map(([k, l]) => (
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

// One whole HSK 4 (3.0) test, a section at a time: "Chấm ngay" shows the answer and explanation as you pick,
// "Nộp bài" grades everything and keeps the score. The writing section is marked by the learner against the sample.
export default function Exam3RunPage({ test: no }) {
  const test = test3ByNo(no);
  const prev = useMemo(() => loadResult3(no), [no]);
  const [section, setSection] = useState('listening');
  const [answers, setAnswers] = useState({});
  const [marks, setMarks] = useState({});
  const [texts, setTexts] = useState({});
  const [open, setOpen] = useState({});
  const [instant, setInstant] = useState(false);
  const [done, setDone] = useState(null); // the grade once handed in

  const grade = useMemo(() => gradeTest3(test, answers, marks), [test, answers, marks]);
  const review = !!done;
  const show = review || instant;
  const setAnswer = (n, i) => !review && setAnswers((a) => ({ ...a, [n]: i }));
  const count = (s) => test[s].filter((q) => isAnswered3(q, s === 'writing' ? texts[q.no] : answers[q.no], s)).length;
  const submit = () => {
    const g = gradeTest3(test, answers, marks);
    saveResult3(no, { answers, marks, texts }, g);
    setDone(g);
    window.scrollTo({ top: 0 });
  };
  const again = () => {
    setAnswers({});
    setMarks({});
    setTexts({});
    setOpen({});
    setDone(null);
    setSection('listening');
    window.scrollTo({ top: 0 });
  };

  const blocks = blocks3(test, section);
  return (
    <div className="e3-run">
      <div className="e3-bar">
        <Link to="/exam3" className="btn secondary small">
          ← Các đề 3.0
        </Link>
        <h2>HSK 4 · 3.0 — Đề {test.test}</h2>
      </div>

      {review && (
        <div className="e3-result" role="status">
          <div className={'e3-total' + (done.pass ? ' pass' : '')}>
            {done.total}/300 · {done.pass ? 'Đạt' : `Chưa đạt (cần ${PASS3})`}
          </div>
          <div className="e3-scores">
            {SECTIONS3.map((s) => (
              <span key={s}>
                {SECTION3_NAME[s]} <b>{done[s].score}</b>/{done[s].total}
              </span>
            ))}
          </div>
          <p className="e3-note">Điểm Viết lấy theo phần bạn tự đánh dấu “Đạt” so với bài mẫu. Bấm tab từng phần để xem đáp án.</p>
          <button type="button" className="btn" onClick={again}>
            Làm lại
          </button>
        </div>
      )}
      {!review && prev && (
        <p className="e3-note">
          Lần làm gần nhất: {prev.total}/300 (tốt nhất {prev.best}).
        </p>
      )}

      <div className="exam-tabs" role="tablist">
        {SECTIONS3.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={section === s} className={'chip' + (section === s ? ' active' : '')} onClick={() => { setSection(s); window.scrollTo({ top: 0 }); }}>
            {SECTION3_NAME[s]} {count(s)}/{test[s].length}
          </button>
        ))}
        {!review && (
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
              mark={marks[q.no]}
              setMark={(n, v) => setMarks((m) => ({ ...m, [n]: v }))}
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
