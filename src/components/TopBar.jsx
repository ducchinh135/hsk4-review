import { Link } from '../router.jsx';
import AccountBlock from './AccountBlock.jsx';

// Sticky bar above the content: the logo on phones, the account on the right.
export default function TopBar({ account, onLogin }) {
  return (
    <div className="topbar">
      <Link to="/dashboard" className="brand topbar-brand" title="HSK4">
        <span className="brand-mark han" aria-hidden="true">汉</span>
        <span className="brand-text">HSK4</span>
      </Link>
      <div className="topbar-right">
        <AccountBlock account={account} onLogin={onLogin} />
      </div>
    </div>
  );
}
