import { useMemo } from 'react';
import { PASS3, TESTS3, loadResult3 } from '../exam3.js';
import { Link } from '../router.jsx';

// The ten HSK 4 (3.0) tests as covers, with the best score out of 300 of each.
export default function Exam3HubPage() {
  const results = useMemo(() => Object.fromEntries(TESTS3.map((t) => [t.test, loadResult3(t.test)])), []);
  return (
    <div className="exam-hub">
      <div className="list-filters">
        <p className="e3-lead">
          HSK 4 theo chuẩn <b>3.0</b>: 70 câu (Nghe 32 · Đọc 32 · Viết 6), mỗi phần 100 điểm, đạt từ {PASS3}/300. Audio phát trực tiếp từ máy chủ nguồn, cần có mạng.
        </p>
        <Link to="/exam" className="btn secondary small">
          ← Đề chuẩn 2.0
        </Link>
      </div>
      <div className="cover-grid">
        {TESTS3.map((t) => {
          const r = results[t.test];
          return (
            <Link key={t.test} to={`/exam3/${t.test}`} className="cover e3-cover">
              <span className="cover-bg han" aria-hidden="true">四</span>
              <span className="cover-tag">HSK 3.0</span>
              <span className="cover-title">Đề {t.test}</span>
              <span className="cover-sub">70 câu · {t.minutes.listening + t.minutes.reading + t.minutes.writing} phút</span>
              <span className="cover-foot">
                {r ? (
                  <>
                    <span>Gần nhất {r.total}/300</span>
                    <b className={r.best >= PASS3 ? 'pass' : ''}>Tốt nhất {r.best}</b>
                  </>
                ) : (
                  <span>Chưa làm</span>
                )}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
