import { useEffect, useMemo, useState } from 'react';
import { GoalChoices, QuestList, WeekStrip, XpRing } from '../components/ProgressBits.jsx';
import TreeSvg from '../components/TreeSvg.jsx';
import { useApp } from '../context/AppContext.jsx';
import { loadLastPage, markSummary, sectionProgress, wordOfDay } from '../dashboard.js';
import { studyDay } from '../day.js';
import { latestRealAttempt, loadAttempts, score300, subscribeAttempts } from '../exam.js';
import { latestReal3 } from '../exam3.js';
import { ALL_HANZI } from '../lessons.js';
import { Link } from '../router.jsx';
import { SECTIONS } from '../routes.js';
import { loadSeen, saveSeen } from '../settings.js';
import { daysUntil } from './SettingsPage.jsx';
import Icon from '../components/Icon.jsx';

const MARKS = [
  ['k', 'Đã thuộc', 'correct'],
  ['r', 'Cần ôn', 'retry'],
];

function useAttempts() {
  const [attempts, setAttempts] = useState(loadAttempts);
  useEffect(() => subscribeAttempts(() => setAttempts(loadAttempts())), []);
  return attempts;
}

// Tổng quan: continue where you left off, the word of the day, progress numbers and shortcuts.
export default function DashboardPage() {
  const { marks, speech, account, progress } = useApp();
  const { todayXp, goal, streak, dayXp, today, quests, tree, leafList, settings } = progress;
  // the first visit after the motivation update: a one-line welcome instead of a burst of celebrations
  const [welcome] = useState(() => !loadSeen().started && leafList.length > 0);
  useEffect(() => {
    const seen = loadSeen();
    if (!seen.started) saveSeen({ badges: [...new Set([...seen.badges, ...progress.badges])], level: Math.max(seen.level, tree.level), started: true });
    // once, on the first visit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const left = daysUntil(settings.examDate);
  const all = marks.marks;
  const attempts = useAttempts();
  const last = useMemo(loadLastPage, []);
  const sum = useMemo(() => markSummary(all), [all]);
  const lines = useMemo(() => sectionProgress(all, attempts), [all, attempts]);
  const [word] = useState(() => wordOfDay(studyDay(), marks.getMark));
  const [hanzi, pinyin, meaning] = word;
  const real2 = latestRealAttempt(attempts);
  const exam2 = score300(real2);
  // the latest real exam of either standard
  const real3 = useMemo(() => latestReal3().latest, [attempts]); // eslint-disable-line react-hooks/exhaustive-deps
  const exam = real3 && (!exam2 || real3.at > real2.at) ? { total: real3.total, writing: 1, std: `3.0 · đề ${real3.test}` } : exam2 && { ...exam2, std: '2.0' };
  const others = sum.grammar + sum.compare + sum.listening + sum.reading + sum.exam;
  const user = account.user;
  const mark = marks.getMark(hanzi);

  return (
    <div className="dash">
      <section className="dash-hero">
        <div className="dash-hello">Chào {user ? user.username : 'bạn'} <Icon name="wave" /></div>
        <h1 className="dash-hero-title">{last ? `Tiếp tục: ${last.title}` : 'Bắt đầu với Bài 1'}</h1>
        <Link to={last ? last.path : '/vocab/review'} className="btn dash-hero-btn">
          <Icon name="play" /> {last ? 'Học tiếp' : 'Bắt đầu'}
        </Link>
      </section>

      {welcome && <div className="card dash-welcome"><Icon name="tree" /> Cây của bạn đã có {leafList.length} lá từ những từ bạn đã thuộc.</div>}

      <section className="card dash-today" aria-label="Hôm nay">
        <div className="dash-today-top">
          <XpRing value={todayXp} max={goal} size={76} />
          <div>
            <div className="dash-card-title">Hôm nay</div>
            <div className="dash-today-xp">
              <b>{todayXp}</b> / {goal} XP
            </div>
            <div className="muted small-text">{todayXp >= goal ? <><Icon name="water" /> Đã tưới cây hôm nay</> : `Còn ${goal - todayXp} XP để tưới cây`}</div>
          </div>
          <div className={'dash-streak' + (streak.studiedToday ? ' on' : '')}>
            <span className="dash-streak-num"><Icon name="streak" /> {streak.streak}</span>
            <span className="muted small-text">ngày liên tiếp</span>
            {streak.freezes > 0 && <span className="small-text"><Icon name="freeze" /> {streak.freezes} thẻ giữ chuỗi</span>}
          </div>
        </div>
        <WeekStrip dayXp={dayXp} today={today} frozen={streak.frozen} />
        {!streak.studiedToday && streak.streak > 0 && <div className="dash-nudge">Học hôm nay để giữ chuỗi {streak.streak} ngày!</div>}
        {left !== null && left >= 0 && <div className="muted small-text"><Icon name="calendar" /> Còn {left} ngày đến ngày thi</div>}
      </section>

      <section className="card dash-quests" aria-label="Nhiệm vụ hôm nay">
        <div className="dash-card-title">Nhiệm vụ hôm nay</div>
        <QuestList quests={quests} />
        <div className="muted small-text">Xong cả 3 nhiệm vụ: +10 XP</div>
      </section>

      <Link to="/tree" className="card dash-tree" aria-label={`Cây chữ Hán: ${tree.name}`}>
        <div className="dash-card-title">Cây chữ Hán · {tree.name}</div>
        <TreeSvg tree={tree} leaves={leafList} labelled={10} className="small" />
        <div className="muted small-text">
          {tree.leaves} lá · {tree.fruits} quả{tree.next ? ` · còn ${tree.next - tree.leaves} lá lên cấp` : ''}
        </div>
      </Link>

      <section className="card dash-word" aria-label="Từ hôm nay">
        <div className="dash-card-title">Từ hôm nay</div>
        <div className="dash-word-han han">{hanzi}</div>
        <div className="dash-word-pinyin">{pinyin}</div>
        <div className="dash-word-meaning muted">{meaning}</div>
        <div className="dash-word-actions">
          {speech.supported && (
            <button type="button" className="btn secondary small" aria-label={'Nghe ' + hanzi} onClick={() => speech.speak(hanzi, 'dash-' + hanzi)}>
              <Icon name="audio" /> Nghe
            </button>
          )}
          {MARKS.map(([s, label, icon]) => (
            <button key={s} type="button" className={'btn small ' + (mark === s ? '' : 'secondary')} aria-pressed={mark === s} onClick={() => marks.toggleMark(hanzi, s)}>
              <Icon name={icon} /> {label}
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
          <div className="muted">{exam ? `đề thi thật gần nhất (${exam.std})` + (exam.writing === null ? ' (không có Viết)' : '') : 'Chưa thi thật'}</div>
        </div>
        <div className="card dash-stat">
          <div className="dash-stat-num">{others}</div>
          <div className="muted">mục cần ôn ở các phần khác</div>
        </div>
      </section>

      <section className="dash-shortcuts" aria-label="Chuyên mục">
        {lines.map((l) => {
          const s = SECTIONS.find((x) => x.id === l.id);
          return (
            <Link key={l.id} to={s.path} className="card dash-shortcut">
              <span className="dash-shortcut-icon" aria-hidden="true"><Icon name={s.icon} /></span>
              <span>
                <span className="dash-shortcut-name">{s.label}</span>
                <span className="dash-shortcut-line muted">{l.line}</span>
              </span>
            </Link>
          );
        })}
      </section>
      {!settings.goalChosen && (
        <div className="celebrate-backdrop">
          <div className="celebrate goal-dialog" role="dialog" aria-modal="true" aria-label="Chọn mục tiêu mỗi ngày">
            <h2>Mỗi ngày bạn muốn học bao nhiêu?</h2>
            <p className="muted">Mỗi câu đúng được 2 XP. Đạt mục tiêu thì cây chữ Hán được tưới. Đổi lại lúc nào cũng được trong Cài đặt.</p>
            <GoalChoices goal={goal} onPick={progress.setGoal} />
          </div>
        </div>
      )}
    </div>
  );
}
