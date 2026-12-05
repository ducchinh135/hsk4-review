import { useEffect, useRef, useState } from 'react';
import { isMuted, sfx } from '../sfx.js';
import Icon from './Icon.jsx';

// Counts from 0 up to `to` over about 0.8 s (at once when motion is reduced).
function useCountUp(to) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setN(to);
      return undefined;
    }
    const t0 = performance.now();
    let id;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 800);
      setN(Math.round(to * (1 - (1 - k) ** 3)));
      if (k < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [to]);
  return n;
}

// Shown at the end of a run, before the page's own summary: XP earned, the day's goal, the streak, new
// leaves on the tree, new badges and a new tree level. "Tiếp tục" closes it.
export default function Celebration({ data, badges, onClose }) {
  const xp = useCountUp(data.xp);
  const btn = useRef(null);
  useEffect(() => {
    btn.current?.focus();
    if (!isMuted()) sfx.win();
  }, []);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const pct = Math.min(100, Math.round((data.todayAfter / data.goal) * 100));
  const badgeInfo = badges.filter((b) => data.newBadges.includes(b.id));

  return (
    <div className="celebrate-backdrop">
      <div className="celebrate" role="dialog" aria-modal="true" aria-label="Kết quả lượt học">
        {data.levelUp ? (
          <div className="celebrate-level">
            <Icon name="tree" /> Cây đã lên cấp <b>{data.levelUp.name}</b>!
          </div>
        ) : null}
        <div className="celebrate-xp">
          +{xp} <span>XP</span>
        </div>
        {data.bonus && <div className="celebrate-note"><Icon name="gift" /> Xong cả 3 nhiệm vụ hôm nay: +10 XP</div>}
        <div className="celebrate-row">
          <div className="celebrate-label">
            Mục tiêu hôm nay {data.goalHit && <b className="celebrate-hit"><Icon name="water" /> Đã tưới cây!</b>}
          </div>
          <div className="bar celebrate-bar">
            <i style={{ width: pct + '%' }} />
          </div>
          <div className="celebrate-num">
            {data.todayAfter} / {data.goal} XP
          </div>
        </div>
        <div className={'celebrate-streak' + (data.lit ? ' lit' : '')}>
          <span className="flame" aria-hidden="true"><Icon name="streak" /></span> Chuỗi {data.streak} ngày
          {data.lit && <span className="celebrate-note"> · hôm nay đã tính!</span>}
        </div>
        {data.newLeaves.length > 0 && (
          <div className="celebrate-row">
            <div className="celebrate-label"><Icon name="leaf" /> {data.newLeaves.length} lá mới trên cây</div>
            <div className="celebrate-leaves">
              {data.newLeaves.slice(0, 12).map((h) => (
                <span key={h} className="leaf-chip han">
                  {h}
                </span>
              ))}
              {data.newLeaves.length > 12 && <span className="muted">+{data.newLeaves.length - 12}</span>}
            </div>
          </div>
        )}
        {badgeInfo.length > 0 && (
          <div className="celebrate-row">
            <div className="celebrate-label">Huy hiệu mới</div>
            <div className="celebrate-badges">
              {badgeInfo.map((b) => (
                <span key={b.id} className="badge-chip">
                  <Icon name={b.icon} /> {b.label}
                </span>
              ))}
            </div>
          </div>
        )}
        <button ref={btn} type="button" className="btn celebrate-go" onClick={onClose}>
          Tiếp tục
        </button>
      </div>
    </div>
  );
}
