import { Link } from '../router.jsx';
import { useApp } from '../context/AppContext.jsx';
import AccountBlock from './AccountBlock.jsx';
import SearchBox from './SearchBox.jsx';
import { XpRing } from './ProgressBits.jsx';
import Icon from './Icon.jsx';

// Sticky bar above the content: the logo on phones; the streak, today's XP ring and the account on the right.
export default function TopBar({ account, onLogin }) {
  const { progress } = useApp();
  const { streak, todayXp, goal } = progress;
  return (
    <div className="topbar">
      <Link to="/dashboard" className="brand topbar-brand" title="HSK4">
        <span className="brand-mark han" aria-hidden="true">汉</span>
        <span className="brand-text">HSK4</span>
      </Link>
      <SearchBox />
      <div className="topbar-right">
        <Link to="/dashboard" className={'topbar-streak' + (streak.studiedToday ? ' on' : '')} title={streak.studiedToday ? `Chuỗi ${streak.streak} ngày` : 'Học hôm nay để giữ chuỗi'}>
          <Icon name="streak" /> {streak.streak}
          {streak.freezes > 0 && <span className="topbar-ice" title={`${streak.freezes} thẻ giữ chuỗi`}><Icon name="freeze" />{streak.freezes}</span>}
        </Link>
        <Link to="/dashboard" className="topbar-xp" title={`Hôm nay ${todayXp} / ${goal} XP`}>
          <XpRing value={todayXp} max={goal} size={34} />
        </Link>
        <AccountBlock account={account} onLogin={onLogin} />
      </div>
    </div>
  );
}
