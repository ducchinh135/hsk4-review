import { useMemo, useState } from 'react';
import { PARTS3, PART3_NAME, clearDraft3, history3, loadDraft3, partCount3, partMax3, partMinutes3, partPass3, saveDraft3, test3ByNo } from '../exam3.js';
import { Link, navigate } from '../router.jsx';
import Icon from '../components/Icon.jsx';

const PART_ICON = { full: 'layers', listening: 'listening', reading: 'book', writing: 'pencil' };
const when = (at) => new Date(at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

// One HSK 4 (3.0) test: pick how to take it (timed or practice), then the whole test or one section; below, every
// handed-in run with its score and a link to look at it again. Starting writes a fresh draft and opens the room;
// a run left half way is offered to carry on.
export default function Exam3TestPage({ test: no }) {
  const test = test3ByNo(no);
  const [mode, setMode] = useState('real');
  const draft = useMemo(() => loadDraft3(no), [no]);
  const history = useMemo(() => history3(no), [no]);

  const start = (part) => {
    clearDraft3(no);
    saveDraft3(no, { mode, part, answers: {}, marks: {}, texts: {}, endAt: mode === 'real' ? Date.now() + partMinutes3(test, part) * 60000 : 0 });
    navigate(`/exam3/${no}/${part}`);
  };

  return (
    <div className="mock">
      <Link to="/exam3" className="mock-back">
        <Icon name="back" /> Danh sách đề
      </Link>
      <p className="mock-lead">HSK 4 · chuẩn 3.0</p>
      <h1 className="mock-title">
        <span className="mock-mark">Đề {test.test}</span>
      </h1>
      <p className="mock-desc">
        Đề thi thử theo cấu trúc kỳ thi HSK 4 mới. Có thể làm cả đề hoặc từng phần, mỗi phần có giờ riêng. Làm xong sẽ thấy điểm từng kỹ năng, xem lại đáp án kèm
        lời giải, câu sai tự vào Sổ lỗi sai.
      </p>

      {draft && (
        <div className="mock-draft">
          <span>
            Bạn đang làm dở <b>{PART3_NAME[draft.part]}</b> ({draft.mode === 'real' ? 'thi thật' : 'ôn tập'}).
          </span>
          <Link to={`/exam3/${no}/${draft.part}`} className="btn small">
            <Icon name="play" /> Tiếp tục
          </Link>
        </div>
      )}

      <div className="mock-head">
        <h2>Chọn phần thi</h2>
        <div className="mock-modes" role="radiogroup" aria-label="Cách làm bài">
          {[
            ['real', 'hourglass', 'Thi thật'],
            ['study', 'grammar', 'Ôn tập'],
          ].map(([m, icon, label]) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} className={'chip' + (mode === m ? ' active' : '')} onClick={() => setMode(m)}>
              <Icon name={icon} /> {label}
            </button>
          ))}
        </div>
      </div>
      <p className="mock-mode-hint">{mode === 'real' ? 'Thi thật: tính giờ, chấm khi nộp, hết giờ bài tự nộp.' : 'Ôn tập: không giới hạn giờ, bật “Chấm ngay” để thấy đáp án khi chọn.'}</p>

      <div className="mock-parts">
        {PARTS3.map((p) => (
          <div key={p} className="mock-part">
            <div className="mock-part-top">
              <span className="mock-part-icon">
                <Icon name={PART_ICON[p]} />
              </span>
              <b>{PART3_NAME[p]}</b>
            </div>
            <p className="mock-part-meta">
              {p === 'full' ? 'Nghe + Đọc + Viết · ' : ''}
              {partCount3(test, p)} câu · {partMinutes3(test, p)} phút · {partMax3(p)} điểm, đỗ từ {partPass3(p)}
            </p>
            <button type="button" className="mock-start" onClick={() => start(p)}>
              <Icon name="play" /> {draft && draft.part === p ? 'Làm lại từ đầu' : 'Bắt đầu làm bài'}
            </button>
          </div>
        ))}
      </div>
      {draft && <p className="mock-mode-hint">Bắt đầu phần mới sẽ bỏ bài đang làm dở.</p>}

      <h2 className="mock-h2">
        <Icon name="history" /> Lịch sử làm bài
      </h2>
      {history.length === 0 ? (
        <p className="muted">Bạn chưa làm đề này.</p>
      ) : (
        <div className="mock-history">
          {history.map((h) => {
            const pass = h.total >= partPass3(h.part);
            return (
              <div key={h.at} className="mock-attempt">
                <span className="mock-attempt-part">
                  <Icon name={PART_ICON[h.part]} /> {PART3_NAME[h.part]}
                  <span className="mock-attempt-mode">{h.mode === 'real' ? 'Thi thật' : 'Ôn tập'}</span>
                </span>
                <span className="mock-attempt-when">{when(h.at)}</span>
                <span className={'mock-score' + (pass ? ' pass' : '')}>
                  {h.total}/{h.max} · {pass ? 'Đạt' : 'Chưa đạt'}
                </span>
                <Link to={`/exam3/${no}/${h.part}?review=${h.at}`} className="btn secondary small">
                  Xem lại
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
