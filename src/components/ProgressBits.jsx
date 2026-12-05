import { GOALS } from '../progress.js';
import Icon from './Icon.jsx';

// A ring showing value / max, with the value in the middle.
export function XpRing({ value, max, size = 64, label }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const k = Math.min(1, max ? value / max : 0);
  return (
    <svg className={'xp-ring' + (k >= 1 ? ' full' : '')} width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={label || `${value} / ${max} XP`}>
      <circle cx="32" cy="32" r={r} className="xp-ring-bg" />
      <circle cx="32" cy="32" r={r} className="xp-ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - k)} transform="rotate(-90 32 32)" />
      <text x="32" y="36" textAnchor="middle" className="xp-ring-text">
        {k >= 1 ? '' : value}
      </text>
      {k >= 1 && <Icon name="water" size={24} x={20} y={20} className="xp-ring-icon" />}
    </svg>
  );
}

const WEEK = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
// This week (Monday to Sunday): a flame on study days, a snowflake on days a freeze covered, today outlined.
export function WeekStrip({ dayXp, today, frozen, studied = 10 }) {
  const monday = today - ((today + 3) % 7); // day 0 (1970-01-01) was a Thursday
  return (
    <div className="week-strip" aria-label="Tuần này">
      {WEEK.map((name, i) => {
        const d = monday + i;
        const done = (dayXp[d] || 0) >= studied;
        const ice = frozen.includes(d);
        return (
          <div key={name} className={'week-day' + (d === today ? ' today' : '') + (done ? ' done' : '') + (d > today ? ' future' : '')}>
            <span className="week-icon" aria-hidden="true">{done ? <Icon name="streak" /> : ice ? <Icon name="freeze" /> : '·'}</span>
            <span className="week-name">{name}</span>
          </div>
        );
      })}
    </div>
  );
}

export function QuestList({ quests }) {
  return (
    <ul className="quest-list">
      {quests.map((q) => (
        <li key={q.id} className={'quest' + (q.complete ? ' complete' : '')}>
          <span className="quest-check" aria-hidden="true">{q.complete ? <Icon name="check" /> : ''}</span>
          <span className="quest-text">
            <span className="quest-label">{q.label}</span>
            <span className="bar quest-bar">
              <i style={{ width: Math.min(100, (q.done / q.target) * 100) + '%' }} />
            </span>
          </span>
          <span className="quest-num">
            {Math.min(q.done, q.target)}/{q.target}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function GoalChoices({ goal, onPick }) {
  return (
    <div className="goal-choices" role="radiogroup" aria-label="Mục tiêu XP mỗi ngày">
      {GOALS.map(([g, name]) => (
        <button key={g} type="button" role="radio" aria-checked={g === goal} className={'goal-choice' + (g === goal ? ' on' : '')} onClick={() => onPick(g)}>
          <b>{name}</b>
          <span>{g} XP/ngày</span>
        </button>
      ))}
    </div>
  );
}
