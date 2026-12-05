import { Link } from '../router.jsx';
import { SECTIONS, SECTION_GROUPS, sectionOf } from '../routes.js';
import Icon from './Icon.jsx';

function RailLink({ s, current }) {
  const on = s.id === current;
  return (
    <Link to={s.path} className={'rail-link' + (on ? ' active' : '')} aria-current={on ? 'page' : undefined} title={s.label}>
      <span className="rail-icon" aria-hidden="true"><Icon name={s.icon} /></span>
      <span className="rail-text">{s.label}</span>
    </Link>
  );
}

// Left icon rail under the top bar: one square tile per section (icon over a small label), groups split by a thin
// line. `page` is route.page. Hidden on phones, which use the bottom bar.
export default function Sidebar({ page }) {
  const current = sectionOf(page);
  return (
    <nav className="sidebar" aria-label="Chuyên mục">
      {SECTIONS.filter((s) => s.group === null).map((s) => <RailLink key={s.id} s={s} current={current} />)}
      {SECTION_GROUPS.map((g) => (
        <div key={g} className="rail-group" role="group" aria-label={g}>
          {SECTIONS.filter((s) => s.group === g).map((s) => <RailLink key={s.id} s={s} current={current} />)}
        </div>
      ))}
    </nav>
  );
}
