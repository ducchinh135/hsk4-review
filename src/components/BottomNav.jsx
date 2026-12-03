import { useCallback, useState } from 'react';
import { Link } from '../router.jsx';
import { BOTTOM_TABS, LEARN_SECTIONS, SECTIONS, bottomTabOf } from '../routes.js';
import AccountBlock from './AccountBlock.jsx';
import Sheet from './Sheet.jsx';
import { splitLabel } from './Sidebar.jsx';

// Phone navigation: four tabs; "Học" and "Tôi" open a sheet.
export default function BottomNav({ page, account, onLogin }) {
  const [sheet, setSheet] = useState(null); // null | 'learn' | 'me'
  const close = useCallback(() => setSheet(null), []);
  const active = sheet || bottomTabOf(page);
  return (
    <>
      <nav className="bottomnav" aria-label="Điều hướng">
        {BOTTOM_TABS.map((t) => {
          const inner = (
            <>
              <span className="bn-icon" aria-hidden="true">{t.icon}</span>
              <span className="bn-label">{t.label}</span>
            </>
          );
          const cls = 'bn-item' + (t.id === active ? ' active' : '');
          return t.path ? (
            <Link key={t.id} to={t.path} className={cls} aria-current={t.id === active ? 'page' : undefined} onClick={close}>{inner}</Link>
          ) : (
            <button key={t.id} type="button" className={cls} aria-expanded={sheet === t.id} onClick={() => setSheet(sheet === t.id ? null : t.id)}>{inner}</button>
          );
        })}
      </nav>
      <Sheet open={sheet === 'learn'} onClose={close} title="Học">
        <div className="learn-grid">
          {LEARN_SECTIONS.map((id) => {
            const s = SECTIONS.find((x) => x.id === id);
            const { icon, text } = splitLabel(s.label);
            return (
              <Link key={id} to={s.path} className="learn-item" onClick={close}>
                <span className="learn-icon" aria-hidden="true">{icon}</span>
                <span>{text}</span>
              </Link>
            );
          })}
        </div>
      </Sheet>
      <Sheet open={sheet === 'me'} onClose={close} title="Tôi">
        <div className="learn-grid me-links">
          {['tree', 'badges', 'settings'].map((id) => {
            const s = SECTIONS.find((x) => x.id === id);
            const { icon, text } = splitLabel(s.label);
            return (
              <Link key={id} to={s.path} className="learn-item" onClick={close}>
                <span className="learn-icon" aria-hidden="true">{icon}</span>
                <span>{text}</span>
              </Link>
            );
          })}
        </div>
        <AccountBlock account={account} onLogin={() => { close(); onLogin(); }} stacked />
      </Sheet>
    </>
  );
}
