import { Link } from '../router.jsx';
import Icon from './Icon.jsx';
import { PAGES } from '../routes.js';

// Main navigation. `page` is route.page; an exercise run still counts as the Practice section and
// one lesson as the lesson list.
export default function NavBar({ page }) {
  const current = page === 'exercise' ? 'practice' : page === 'vocab-lesson' ? 'vocab-lessons' : page;
  return (
    <nav className="nav-tabs" aria-label="Điều hướng chính">
      {PAGES.map((p) => (
        <Link key={p.page} to={p.path} className={'nav-tab' + (p.page === current ? ' active' : '')} aria-current={p.page === current ? 'page' : undefined}>
          <Icon name={p.icon} /> {p.label}
        </Link>
      ))}
    </nav>
  );
}
