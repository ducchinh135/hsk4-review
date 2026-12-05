import { useState } from 'react';
import ReminderBox from '../components/ReminderBox.jsx';
import { GoalChoices } from '../components/ProgressBits.jsx';
import { useApp } from '../context/AppContext.jsx';
import { studyDay } from '../day.js';
import { isMuted, setMuted } from '../sfx.js';
import Icon from '../components/Icon.jsx';

// Days from today until the exam date ('YYYY-MM-DD'), or null.
export function daysUntil(date, now = new Date()) {
  if (!date) return null;
  const [y, m, d] = date.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 864e5) - studyDay(now);
}

// Settings: daily goal, exam date, sound, account.
export default function SettingsPage({ onLogin }) {
  const { progress, account } = useApp();
  const { settings } = progress;
  const [muted, setMutedState] = useState(isMuted);
  const left = daysUntil(settings.examDate);

  return (
    <div className="settings-page">
      <section className="card settings-box">
        <h2>Mục tiêu mỗi ngày</h2>
        <p className="muted">Đạt mục tiêu thì cây được tưới <Icon name="water" />. Một ngày có từ 10 XP là ngày có học, giữ được chuỗi.</p>
        <GoalChoices goal={settings.goal} onPick={progress.setGoal} />
      </section>
      <section className="card settings-box">
        <h2>Ngày thi</h2>
        <label className="settings-row">
          <span>Ngày thi HSK4 của bạn</span>
          <input type="date" value={settings.examDate} onChange={(e) => progress.saveSettings({ examDate: e.target.value })} />
        </label>
        {left !== null && <p className="muted">{left > 0 ? `Còn ${left} ngày nữa.` : left === 0 ? 'Hôm nay là ngày thi. Chúc bạn may mắn!' : 'Ngày thi đã qua.'}</p>}
      </section>
      <ReminderBox user={account.user} onLogin={onLogin} />
      <section className="card settings-box">
        <h2>Âm thanh</h2>
        <label className="settings-row">
          <span>Âm thanh trong game và màn ăn mừng</span>
          <input
            type="checkbox"
            checked={!muted}
            onChange={(e) => {
              setMuted(!e.target.checked);
              setMutedState(!e.target.checked);
            }}
          />
        </label>
      </section>
      {account.available && (
        <section className="card settings-box">
          <h2>Tài khoản</h2>
          {account.user ? (
            <div className="settings-row">
              <span>
                Đăng nhập: <b>{account.user.username}</b>. Tiến độ, XP và cài đặt được đồng bộ giữa các máy.
              </span>
              <button type="button" className="btn secondary small" onClick={account.logout}>
                Đăng xuất
              </button>
            </div>
          ) : (
            <div className="settings-row">
              <span>Đăng nhập để giữ tiến độ và XP trên mọi máy.</span>
              <button type="button" className="btn small" onClick={onLogin}>
                Đăng nhập
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
