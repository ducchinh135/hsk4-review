import { useApp } from '../context/AppContext.jsx';
import { BADGES } from '../progress.js';
import Icon from '../components/Icon.jsx';

// Every badge: earned ones in colour, the others greyed out with how to earn them.
export default function BadgesPage() {
  const { progress } = useApp();
  const { badges, streak, stats, totalXp } = progress;
  return (
    <div className="badges-page">
      <div className="badge-stats">
        <div className="card dash-stat">
          <div className="dash-stat-num accent">{badges.length}<span className="dash-stat-of">/{BADGES.length}</span></div>
          <div className="muted">huy hiệu</div>
        </div>
        <div className="card dash-stat">
          <div className="dash-stat-num"><Icon name="streak" /> {streak.longest}</div>
          <div className="muted">chuỗi dài nhất (ngày)</div>
        </div>
        <div className="card dash-stat">
          <div className="dash-stat-num">{totalXp}</div>
          <div className="muted">tổng XP</div>
        </div>
        <div className="card dash-stat">
          <div className="dash-stat-num">{stats.perfectRuns}</div>
          <div className="muted">lượt không sai</div>
        </div>
      </div>
      <div className="badge-grid">
        {BADGES.map((b) => {
          const on = badges.includes(b.id);
          return (
            <div key={b.id} className={'card badge' + (on ? ' on' : '')}>
              <div className="badge-icon" aria-hidden="true"><Icon name={b.icon} /></div>
              <div className="badge-label">{b.label}</div>
              <div className="badge-how muted">{on ? 'Đã đạt' : b.how}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
