import { useMemo } from 'react';
import { PASS3, TESTS3, history3, loadDraft3, loadResult3, minutes3 } from '../exam3.js';
import { Link } from '../router.jsx';
import Icon from '../components/Icon.jsx';

// Where a test stands, as the small label under its card.
function status(n) {
  const draft = loadDraft3(n);
  if (draft) return { cls: 'doing', text: 'Đang làm dở' };
  const r = loadResult3(n);
  if (r && typeof r.best === 'number' && r.total !== undefined) return { cls: r.best >= PASS3 ? 'pass' : 'done', text: `Tốt nhất ${r.best}/300` };
  if (history3(n).length) return { cls: 'done', text: 'Đã làm từng phần' };
  return { cls: '', text: 'Chưa làm' };
}

// "Thi thử HSK 4": the ten HSK 4 (3.0) tests as cards (number tile, questions, minutes, status).
export default function Exam3HubPage() {
  const rows = useMemo(() => TESTS3.map((t) => ({ t, s: status(t.test) })), []);
  return (
    <div className="mock">
      <p className="mock-lead">Bộ đề thi thử theo chuẩn HSK 3.0 — làm bài có đồng hồ, chấm điểm như thi thật, xem lại đáp án kèm lời giải.</p>
      <h1 className="mock-title">
        <span className="mock-mark">Thi thử HSK 4</span>
      </h1>
      <p className="mock-sub">70 câu · Nghe 32 · Đọc 32 · Viết 6 · mỗi phần 100 điểm, đạt từ {PASS3}/300.</p>
      <div className="mock-grid">
        {rows.map(({ t, s }) => (
          <Link key={t.test} to={`/exam3/${t.test}`} className="mock-card">
            <span className="mock-num">{t.test}</span>
            <span className="mock-name">Đề {t.test}</span>
            <span className="mock-meta">
              <span><Icon name="reading" /> 70 câu</span>
              <span><Icon name="clock" /> {minutes3(t)} phút</span>
            </span>
            <span className={'mock-status ' + s.cls}>{s.text}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
