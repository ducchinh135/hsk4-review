import Icon from './Icon.jsx';

// The account area shown in the top bar and in the phone "Tôi" sheet.
export default function AccountBlock({ account, onLogin, stacked = false }) {
  const { available, user, statusText, statusWarn, logout } = account;
  if (!available) return stacked ? <p className="muted">Chưa kết nối máy chủ — tiến độ lưu trên máy này.</p> : null;
  return (
    <div className={'account' + (stacked ? ' stacked' : '')}>
      <span className={'sync-status' + (statusWarn ? ' warn' : '')} role="status" aria-live="polite">
        {statusText && <><Icon name={statusWarn ? 'warning' : 'cloud'} /> {statusText}</>}
      </span>
      {user ? (
        <>
          <span className="account-name"><Icon name="user" /> {user.username}</span>
          <button className="btn secondary small" type="button" onClick={logout}>Đăng xuất</button>
        </>
      ) : (
        <button className="btn small" type="button" onClick={onLogin}>Đăng nhập</button>
      )}
    </div>
  );
}
