import { useEffect, useMemo, useState } from 'react';
import Sheet from '../components/Sheet.jsx';
import { EXAM_MINUTES, TESTS, WRITING_MINUTES, loadAttempts, loadExamDisplay, saveExamDisplay, subscribeAttempts, testName } from '../exam.js';
import { useMedia } from '../hooks/useMedia.js';
import { EXAM_FILTERS, examCovers, filterTests } from '../mistakes.js';
import { Link, navigate } from '../router.jsx';
import { store } from '../store.js';
import Icon from '../components/Icon.jsx';

const FILTER_KEY = 'hsk4_exam_filter';
const loadFilter = () => {
  try {
    const f = store.getItem(FILTER_KEY);
    return EXAM_FILTERS.some(([k]) => k === f) ? f : 'all';
  } catch {
    return 'all';
  }
};

// The mode dialog of one test: real exam or practice, one question per screen or the whole section.
function ModeBox({ test, onClose }) {
  const [mode, setMode] = useState('real');
  const [display, setDisplay] = useState(loadExamDisplay);
  const start = () => {
    saveExamDisplay(display);
    navigate(`/exam/${test.test}/${mode === 'real' ? 'real' : 'study'}`);
  };
  return (
    <div className="mode-box">
      <div className="mode-row">
        <span className="mode-label">Chế độ</span>
        <div className="filter-chips" role="radiogroup" aria-label="Chế độ">
          {[['real', 'Thi thật', 'time'], ['study', 'Ôn tập', 'grammar']].map(([k, l, icon]) => (
            <button key={k} type="button" role="radio" aria-checked={mode === k} className={'chip' + (mode === k ? ' active' : '')} onClick={() => setMode(k)}>
              <Icon name={icon} /> {l}
            </button>
          ))}
        </div>
      </div>
      <div className="mode-row">
        <span className="mode-label">Hiển thị</span>
        <div className="filter-chips" role="radiogroup" aria-label="Hiển thị">
          {[['one', 'Từng câu'], ['all', 'Cả phần']].map(([k, l]) => (
            <button key={k} type="button" role="radio" aria-checked={display === k} className={'chip' + (display === k ? ' active' : '')} onClick={() => setDisplay(k)}>
              {l}
            </button>
          ))}
        </div>
      </div>
      <ul className="mode-facts">
        <li>100 câu · Nghe 45 · Đọc 40 · Viết 15</li>
        {mode === 'real' ? (
          <li>Khoảng {30 + EXAM_MINUTES + WRITING_MINUTES + 5} phút: audio phát một lần, Đọc {EXAM_MINUTES} phút, Viết {WRITING_MINUTES} phút, chấm điểm cuối bài</li>
        ) : (
          <li>Chấm từng câu ngay, có đáp án, giải thích và nghe lại thoải mái</li>
        )}
      </ul>
      <div className="controls mode-actions">
        <button type="button" className="btn secondary" onClick={onClose}>
          Huỷ
        </button>
        <button type="button" className="btn" onClick={start}>
          Bắt đầu làm bài
        </button>
      </div>
    </div>
  );
}

// The mock tests as book covers (Hanban papers and the book's tests), with attempts and the best real-exam
// score out of 300; a filter; picking a cover opens the mode dialog.
export default function ExamHubPage() {
  const [attempts, setAttempts] = useState(loadAttempts);
  useEffect(() => subscribeAttempts(() => setAttempts(loadAttempts())), []);
  const covers = useMemo(() => examCovers(attempts), [attempts]);
  const [filter, setFilter] = useState(loadFilter);
  const [picked, setPicked] = useState(null);
  const wide = useMedia('(min-width: 768px)');
  const pickFilter = (f) => {
    setFilter(f);
    try {
      store.setItem(FILTER_KEY, f);
    } catch {
      /* ignore */
    }
  };
  const shown = filterTests(TESTS, filter, covers);
  const order = [...shown].sort((a, b) => (a.source === b.source ? a.test - b.test : a.source === 'hanban' ? -1 : 1));
  const test = picked && TESTS.find((t) => t.test === picked);

  return (
    <div className="exam-hub">
      <div className="list-filters">
        <div className="filter-chips" role="group" aria-label="Lọc đề">
          {EXAM_FILTERS.map(([f, label]) => (
            <button key={f} type="button" className={'chip' + (f === filter ? ' active' : '')} onClick={() => pickFilter(f)}>
              {label}
              <span className="n">{filterTests(TESTS, f, covers).length}</span>
            </button>
          ))}
        </div>
        <div className="filter-chips">
          <Link to="/exam3" className="btn small">
            <Icon name="sparkles" /> Đề HSK 3.0 (10 đề)
          </Link>
          <Link to="/exam/history" className="btn secondary small">
            <Icon name="history" /> Lịch sử làm bài
          </Link>
        </div>
      </div>
      {!order.length && <div className="empty-note">Bạn đã làm hết các đề ở mục này. <Icon name="celebrate" /></div>}
      <div className="cover-grid">
        {order.map((t) => {
          const c = covers[t.test];
          return (
            <button key={t.test} type="button" className={'cover' + (t.source === 'hanban' ? ' hanban' : '')} onClick={() => setPicked(t.test)}>
              <span className="cover-bg han" aria-hidden="true">四</span>
              <span className="cover-tag">{t.source === 'hanban' ? 'Hanban' : 'Sách mô phỏng'}</span>
              <span className="cover-title">{t.source === 'hanban' ? t.code : `Đề ${t.test}`}</span>
              <span className="cover-sub">HSK 4 · 100 câu</span>
              <span className="cover-foot">
                {c ? (
                  <>
                    <span>{c.count} lần làm</span>
                    {c.best !== null && <b className={c.pass ? 'pass' : ''}>{c.best}/300</b>}
                  </>
                ) : (
                  <span>Chưa làm</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      {test &&
        (wide ? (
          <div className="celebrate-backdrop" onClick={() => setPicked(null)}>
            <div className="celebrate mode-dialog" role="dialog" aria-modal="true" aria-label={testName(test)} onClick={(e) => e.stopPropagation()}>
              <h2>{testName(test)}</h2>
              <ModeBox test={test} onClose={() => setPicked(null)} />
            </div>
          </div>
        ) : (
          <Sheet open onClose={() => setPicked(null)} title={testName(test)}>
            <ModeBox test={test} onClose={() => setPicked(null)} />
          </Sheet>
        ))}
    </div>
  );
}
