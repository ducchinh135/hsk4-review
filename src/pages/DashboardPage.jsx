import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { loadLastPage, markSummary, sectionProgress, wordOfDay } from '../dashboard.js';
import { studyDay } from '../day.js';
import { latestRealAttempt, loadAttempts, score300, subscribeAttempts } from '../exam.js';
import { ALL_HANZI } from '../lessons.js';
import { Link } from '../router.jsx';
import { SECTIONS } from '../routes.js';
import { splitLabel } from '../components/Sidebar.jsx';

const MARKS = [
  ['k', '✅ Đã thuộc'],
  ['r', '🔁 Cần ôn'],
];

function useAttempts() {
  const [attempts, setAttempts] = useState(loadAttempts);
  useEffect(() => subscribeAttempts(() => setAttempts(loadAttempts())), []);
  return attempts;
}

// Tổng quan: continue where you left off, the word of the day, progress numbers and shortcuts.
export default function DashboardPage() {
  const { marks, speech, account } = useApp();
  const all = marks.marks;
  const attempts = useAttempts();
  const last = useMemo(loadLastPage, []);
  const sum = useMemo(() => markSummary(all), [all]);
  const lines = useMemo(() => sectionProgress(all, attempts), [all, attempts]);
  const [word] = useState(() => wordOfDay(studyDay(), marks.getMark));
  const [hanzi, pinyin, meaning] = word;
  const exam = score300(latestRealAttempt(attempts));
  const others = sum.grammar + sum.compare + sum.listening + sum.reading + sum.exam;
  const user = account.user;
  const mark = marks.getMark(hanzi);

  return (
    <div className="dash">
      <section className="dash-hero">
        <div className="dash-hello">Chào {user ? user.username : 'bạn'} 👋</div>
        <h1 className="dash-hero-title">{last ? `Tiếp tục: ${last.title}` : 'Bắt đầu với Bài 1'}</h1>
        <Link to={last ? last.path : '/vocab/review'} className="btn dash-hero-btn">
          {last ? '▶ Học tiếp' : '▶ Bắt đầu'}
        </Link>
      </section>

      <section className="card dash-word" aria-label="Từ hôm nay">
        <div className="dash-card-title">Từ hôm nay</div>
        <div className="dash-word-han han">{hanzi}</div>
        <div className="dash-word-pinyin">{pinyin}</div>
        <div className="dash-word-meaning muted">{meaning}</div>
        <div className="dash-word-actions">
          {speech.supported && (
            <button type="button" className="btn secondary small" aria-label={'Nghe ' + hanzi} onClick={() => speech.speak(hanzi, 'dash-' + hanzi)}>
              🔊 Nghe
            </button>
          )}
          {MARKS.map(([s, label]) => (
            <button key={s} type="button" className={'btn small ' + (mark === s ? '' : 'secondary')} aria-pressed={mark === s} onClick={() => marks.toggleMark(hanzi, s)}>
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="dash-stats" aria-label="Tiến độ">
        <div className="card dash-stat">
          <div className="dash-stat-num accent">{sum.known}<span className="dash-stat-of">/{ALL_HANZI.length}</span></div>
          <div className="muted">từ đã thuộc</div>
        </div>
        <div className="card dash-stat">
          <div className="dash-stat-num">{sum.wordReview}</div>
          <div className="muted">từ cần ôn</div>
        </div>
        <div className="card dash-stat">
          <div className="dash-stat-num">{exam ? <>{exam.total}<span className="dash-stat-of">/300</span></> : '—'}</div>
          <div className="muted">{exam ? 'đề thi thật gần nhất' + (exam.writing === null ? ' (không có Viết)' : '') : 'Chưa thi thật'}</div>
        </div>
        <div className="card dash-stat">
          <div className="dash-stat-num">{others}</div>
          <div className="muted">mục cần ôn ở các phần khác</div>
        </div>
      </section>

      <section className="dash-shortcuts" aria-label="Chuyên mục">
        {lines.map((l) => {
          const s = SECTIONS.find((x) => x.id === l.id);
          const { icon, text } = splitLabel(s.label);
          return (
            <Link key={l.id} to={s.path} className="card dash-shortcut">
              <span className="dash-shortcut-icon" aria-hidden="true">{icon}</span>
              <span>
                <span className="dash-shortcut-name">{text}</span>
                <span className="dash-shortcut-line muted">{l.line}</span>
              </span>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
