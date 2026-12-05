import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { loadAttempts, subscribeAttempts } from '../exam.js';
import { PARTS as LISTENING_PARTS } from '../listening.js';
import { MISTAKE_KINDS, mistakesOf } from '../mistakes.js';
import { PARTS as READING_PARTS } from '../reading.js';
import { Link } from '../router.jsx';
import { store } from '../store.js';
import Icon from '../components/Icon.jsx';

const TAB_KEY = 'hsk4_mistakes_tab';
const loadTab = () => {
  try {
    return store.getItem(TAB_KEY) || '';
  } catch {
    return '';
  }
};

// Review runs per part for listening and reading, with how many items each holds.
const partRuns = (items, parts, section) =>
  parts
    .map((p) => ({ id: p.id, n: items.filter((x) => x.link === `/${section}/${p.id}/review`).length }))
    .filter((p) => p.n)
    .map((p) => ({ to: `/${section}/${p.id}/review`, label: `Làm lại ${p.id.toUpperCase()} (${p.n})` }));

// Sổ lỗi sai: every item marked "needs review", one tab per kind, each with "Đã hiểu" (clears the mark),
// a link to where it comes from, and a button to practise that kind again.
export default function MistakesPage() {
  const { marks } = useApp();
  const [attempts, setAttempts] = useState(loadAttempts);
  useEffect(() => subscribeAttempts(() => setAttempts(loadAttempts())), []);
  const all = useMemo(() => mistakesOf(marks.marks, attempts), [marks.marks, attempts]);
  const total = MISTAKE_KINDS.reduce((n, k) => n + all[k.id].length, 0);
  const firstFull = (MISTAKE_KINDS.find((k) => all[k.id].length) || MISTAKE_KINDS[0]).id;
  const [tab, setTab] = useState(() => {
    const t = loadTab();
    return MISTAKE_KINDS.some((k) => k.id === t) ? t : firstFull;
  });
  const pick = (t) => {
    setTab(t);
    try {
      store.setItem(TAB_KEY, t);
    } catch {
      /* ignore */
    }
  };
  const kind = MISTAKE_KINDS.find((k) => k.id === tab);
  const items = all[tab];
  const runs =
    tab === 'listening'
      ? partRuns(items, LISTENING_PARTS, 'listening')
      : tab === 'reading'
        ? partRuns(items, READING_PARTS, 'reading')
        : kind.retry && items.length
          ? [{ to: kind.retry, label: `Làm lại (${items.length} mục)` }]
          : [];
  const biggest = [...MISTAKE_KINDS].filter((k) => k.id !== 'exam').sort((a, b) => all[b.id].length - all[a.id].length)[0];

  return (
    <div className="mistakes-page">
      <section className="card mistakes-head">
        <div>
          <div className="mistakes-total">{total}</div>
          <div className="muted">mục đang cần ôn</div>
        </div>
        <p className="muted mistakes-help">Mỗi câu làm sai ở mọi phần đều được ghi vào đây. Làm lại để ôn, rồi bấm “Đã hiểu” khi đã nắm để bỏ khỏi sổ.</p>
        {all[biggest.id].length > 0 && (
          <Link to={biggest.id === 'listening' || biggest.id === 'reading' ? partRuns(all[biggest.id], biggest.id === 'listening' ? LISTENING_PARTS : READING_PARTS, biggest.id)[0].to : biggest.retry} className="btn">
            <Icon name="play" /> Ôn ngay: {biggest.label} ({all[biggest.id].length})
          </Link>
        )}
      </section>

      <div className="filter-chips mistakes-tabs" role="tablist" aria-label="Loại">
        {MISTAKE_KINDS.map((k) => (
          <button key={k.id} type="button" role="tab" aria-selected={k.id === tab} className={'chip' + (k.id === tab ? ' active' : '')} onClick={() => pick(k.id)}>
            <Icon name={k.icon} /> {k.label}
            <span className="n">{all[k.id].length}</span>
          </button>
        ))}
      </div>

      {runs.length > 0 && (
        <div className="list-actions mistakes-runs">
          {runs.map((r) => (
            <Link key={r.to} to={r.to} className="btn small">
              <Icon name="play" /> {r.label}
            </Link>
          ))}
        </div>
      )}

      {!items.length ? (
        <div className="empty-note">Không có mục {kind.label.toLowerCase()} nào cần ôn. <Icon name="celebrate" /></div>
      ) : (
        <div className="item-list">
          {items.map((x) => (
            <div key={x.key} className="item-card mistake">
              <span className="dot dot-r" aria-hidden="true" />
              <Link to={x.link} className="item-text mistake-link">
                <span className={'item-title' + (tab === 'vocab' || tab === 'compare' ? ' han' : '')}>{x.title}</span>
                {x.sub && <span className="item-sub">{x.sub}</span>}
              </Link>
              <button type="button" className="btn secondary small" onClick={() => marks.setMark(x.key, '')} title="Bỏ khỏi sổ lỗi sai">
                <Icon name="check" /> Đã hiểu
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
