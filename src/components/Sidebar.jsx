import { useState } from 'react';
import { Link } from '../router.jsx';
import { SECTIONS, SECTION_GROUPS, sectionOf } from '../routes.js';
import { store } from '../store.js';
import Icon from './Icon.jsx';

const KEY = 'hsk4_sidebar_collapsed';
const load = () => { try { return store.getItem(KEY) === '1'; } catch { return false; } };
const save = (v) => { try { store.setItem(KEY, v ? '1' : '0'); } catch { /* storage unavailable */ } };

function SideLink({ s, current }) {
  const text = s.label;
  const on = s.id === current;
  return (
    <Link to={s.path} className={'side-link' + (on ? ' active' : '')} aria-current={on ? 'page' : undefined} title={text}>
      <span className="side-icon" aria-hidden="true"><Icon name={s.icon} /></span>
      <span className="side-text">{text}</span>
    </Link>
  );
}

// Left navigation, grouped (Học / Kỹ năng / Thi / Khác) under the dashboard link. `page` is route.page.
// Collapsible on wide screens (icons only); always icons-only on tablets, hidden on phones (bottom bar).
export default function Sidebar({ page }) {
  const current = sectionOf(page);
  const [collapsed, setCollapsed] = useState(load);
  const toggle = () => setCollapsed((c) => { save(!c); return !c; });
  return (
    <nav className={'sidebar' + (collapsed ? ' collapsed' : '')} aria-label="Chuyên mục">
      <div className="side-head">
        <Link to="/dashboard" className="brand" title="HSK4">
          <span className="brand-mark han" aria-hidden="true">汉</span>
          <span className="side-text brand-text">HSK4</span>
        </Link>
        <button type="button" className="side-toggle" onClick={toggle} aria-expanded={!collapsed} title={collapsed ? 'Mở rộng' : 'Thu gọn'}>
          <Icon name={collapsed ? 'expand' : 'collapse'} />
        </button>
      </div>
      {SECTIONS.filter((s) => s.group === null).map((s) => <SideLink key={s.id} s={s} current={current} />)}
      {SECTION_GROUPS.map((g) => (
        <div key={g} className="side-group">
          <div className="side-group-label">{g}</div>
          {SECTIONS.filter((s) => s.group === g).map((s) => <SideLink key={s.id} s={s} current={current} />)}
        </div>
      ))}
    </nav>
  );
}
