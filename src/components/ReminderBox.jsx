import { useEffect, useState } from 'react';
import { DEFAULT_HOUR, HOURS, currentPushState, hourLabel, urlBase64ToUint8Array } from '../push.js';
import { store } from '../store.js';

const HOUR_KEY = 'hsk4-remind-hour';
const loadHour = () => {
  const h = Number(store.getItem(HOUR_KEY));
  return Number.isInteger(h) && h >= 0 && h <= 23 && store.getItem(HOUR_KEY) !== null ? h : DEFAULT_HOUR;
};

const post = (path, body) =>
  fetch('/api/push/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => {
    if (!r.ok) throw new Error('push ' + r.status);
  });

// Settings: the daily study reminder (Web Push) and how to add the app to the Home Screen.
export default function ReminderBox({ user, onLogin }) {
  const [state] = useState(currentPushState);
  const [key, setKey] = useState(undefined); // undefined = loading, null = not set up on the server
  const [on, setOn] = useState(false);
  const [hour, setHour] = useState(loadHour);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    fetch('/api/push/key')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => live && setKey(d?.key || null))
      .catch(() => live && setKey(null));
    if (state === 'ready') {
      navigator.serviceWorker.ready
        .then((reg) => reg.pushManager.getSubscription())
        .then((s) => live && setOn(!!s && Notification.permission === 'granted'))
        .catch(() => {});
    }
    return () => {
      live = false;
    };
  }, [state]);

  const subscribe = async (h) => {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) });
    const { p256dh, auth } = sub.toJSON().keys;
    await post('subscribe', { endpoint: sub.endpoint, p256dh, auth, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, hour: h });
  };

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch {
      setError('Không bật được nhắc học. Thử lại sau nhé.');
    }
    setBusy(false);
  };

  const enable = () =>
    run(async () => {
      if ((await Notification.requestPermission()) !== 'granted') {
        setError('Bạn đã không cho phép thông báo. Bật lại trong cài đặt của trình duyệt.');
        return;
      }
      await subscribe(hour);
      setOn(true);
    });
  const disable = () =>
    run(async () => {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await post('unsubscribe', { endpoint: sub.endpoint });
        await sub.unsubscribe();
      }
      setOn(false);
    });
  const changeHour = (h) => {
    setHour(h);
    store.setItem(HOUR_KEY, String(h));
    if (on) run(() => subscribe(h));
  };

  if (key === null && state !== 'ios-install') return null; // reminders are not set up on this server

  return (
    <section className="card settings-box reminder-box">
      <h2>Nhắc học</h2>
      <p className="muted">Mỗi ngày tối đa một thông báo, chỉ khi bạn chưa đạt mục tiêu XP của hôm nay.</p>
      {!user && (
        <div className="settings-row">
          <span>Đăng nhập để bật nhắc học.</span>
          <button type="button" className="btn small" onClick={onLogin}>Đăng nhập</button>
        </div>
      )}
      {user && state === 'ready' && key && (
        <>
          <label className="settings-row">
            <span>Bật nhắc học</span>
            <input type="checkbox" checked={on} disabled={busy} onChange={(e) => (e.target.checked ? enable() : disable())} />
          </label>
          <label className="settings-row">
            <span>Giờ nhắc (giờ máy bạn)</span>
            <select value={hour} onChange={(e) => changeHour(Number(e.target.value))} disabled={busy}>
              {HOURS.map((h) => (
                <option key={h} value={h}>{hourLabel(h)}</option>
              ))}
            </select>
          </label>
        </>
      )}
      {state === 'denied' && <p className="muted">Trình duyệt đang chặn thông báo của trang này. Mở lại trong cài đặt trang web của trình duyệt.</p>}
      {state === 'unsupported' && <p className="muted">Trình duyệt này chưa hỗ trợ thông báo đẩy.</p>}
      {error && <p className="settings-error" role="alert">{error}</p>}
      <details className="install-guide" open={state === 'ios-install'}>
        <summary>Thêm vào màn hình chính</summary>
        <p><b>iPhone / iPad (iOS 16.4 trở lên):</b> mở trang bằng Safari, bấm nút Chia sẻ, chọn “Thêm vào MH chính”, rồi mở app từ biểu tượng mới. Chỉ khi đó iPhone mới nhận được thông báo.</p>
        <p><b>Android (Chrome):</b> menu ⋮, chọn “Cài đặt ứng dụng” hoặc “Thêm vào màn hình chính”.</p>
        <p><b>Máy tính (Chrome, Edge):</b> bấm biểu tượng cài đặt ở cuối thanh địa chỉ.</p>
      </details>
    </section>
  );
}
