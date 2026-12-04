import { unsubscribeThisDevice } from '../push.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { clearActivity, eventsToPush, loadActivity, markSent, mergeServerSummary, mergeServerToday, subscribeActivity, updateActivity } from '../activity.js';
import { studyDay } from '../day.js';
import { attemptsToPush, clearAttempts, mergeServerAttempts, subscribeAttempts } from '../exam.js';
import { clearSettings, loadSettings, mergeServerSettings, saveSeen, subscribeSettings } from '../settings.js';
import { flushPrefs, getBoot, joinAccount, leaveServerMode } from '../store.js';

async function api(method, path, body) {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* not JSON (e.g. static host without a backend) */
  }
  return { ok: res.ok, status: res.status, data };
}

const LOCAL_ONLY = 'Tiến độ đang lưu trên máy này';

// Account + background sync. Hidden (`available` false) when there is no backend.
//  getMarks():     current state to push
//  mergeServer(m): fold server state into local state
//  clearMarks():   wipe local state (on logout, shared browsers)
//  onReplaced():   state changed wholesale, redraw the study view
export function useAccount({ getMarks, mergeServer, clearMarks, onReplaced }) {
  const [available, setAvailable] = useState(false);
  const [ready, setReady] = useState(false); // the account's data has been loaded (or there is no account)
  const [user, setUserState] = useState(null);
  const [status, setStatus] = useState({ text: '', warn: false });

  const userRef = useRef(null);
  const timer = useRef(null);
  const retry = useRef(null);
  const syncing = useRef(false);
  const pending = useRef(false);
  const deps = useRef({});
  deps.current = { getMarks, mergeServer, clearMarks, onReplaced };

  const setUser = (u) => {
    userRef.current = u;
    setUserState(u);
  };
  const say = (text, warn = false) => setStatus({ text, warn });

  // Resolves true when the push succeeded. While one is in flight, a second call only queues a
  // follow-up push and returns the promise of the one in flight.
  const doSync = useRef();
  const run = useRef(Promise.resolve(true));
  doSync.current = (first) => {
    if (!userRef.current) return Promise.resolve(true);
    if (syncing.current) {
      pending.current = true;
      return run.current;
    }
    syncing.current = true;
    pending.current = false;
    run.current = (async () => {
      say('☁ Đang đồng bộ…');
      try {
        const r = await api('POST', '/api/sync', { marks: deps.current.getMarks() });
        if (!userRef.current) return false; // logged out while this was in flight: drop the response
        if (r.status === 401) {
          setUser(null);
          say('Phiên đăng nhập đã hết hạn, hãy đăng nhập lại.', true);
          return false;
        }
        if (!r.ok) throw new Error('sync ' + r.status);
        deps.current.mergeServer(r.data.marks || {});
        // exam attempts: a second request, so an older server without it only loses this part
        const e = await api('POST', '/api/exam-sync', { attempts: attemptsToPush() });
        if (!userRef.current) return false;
        if (e.ok && e.data && Array.isArray(e.data.attempts)) mergeServerAttempts(e.data.attempts);
        else if (e.status !== 404) throw new Error('exam-sync ' + e.status);
        if (!(await syncProgress())) return false;
        if (first) deps.current.onReplaced();
        say('☁ Đã đồng bộ');
        clearTimeout(retry.current);
        retry.current = null;
        return true;
      } catch {
        say('⚠️ Chưa đồng bộ được, sẽ thử lại', true);
        clearTimeout(retry.current);
        retry.current = setTimeout(() => doSync.current(false), 15000);
        return false;
      } finally {
        if (first) setReady(true);
        syncing.current = false;
        if (pending.current) doSync.current(false);
      }
    })();
    return run.current;
  };

  // XP events (in batches until the queue is empty), today's events from other devices, and settings.
  // Resolves false when logged out meanwhile; throws on a server error.
  const syncProgress = async () => {
    for (let round = 0; round < 20; round++) {
      const batch = eventsToPush(loadActivity());
      const a = await api('POST', '/api/activity', { events: batch });
      if (!userRef.current) return false;
      if (a.status === 404) return true; // an older server without Part 2
      if (!a.ok || !a.data) throw new Error('activity ' + a.status);
      const kept = Array.isArray(a.data.accepted) ? a.data.accepted : batch.map((x) => x.id);
      updateActivity((st) => mergeServerSummary(markSent(st, kept), a.data), true);
      if (batch.length < 200 || kept.length < batch.length) break; // events over the day cap stay queued
    }
    const day = studyDay();
    const t = await api('GET', `/api/activity/today?day=${day}`);
    if (!userRef.current) return false;
    if (t.ok && t.data && Array.isArray(t.data.events)) updateActivity((st) => mergeServerToday(st, day, t.data.events), true);
    const local = loadSettings();
    const st = local.updatedAt ? await api('PUT', '/api/settings', local) : await api('GET', '/api/settings');
    if (!userRef.current) return false;
    if (st.ok && st.data) mergeServerSettings(st.data);
    return true;
  };

  // Debounced push after a local edit.
  const scheduleSync = useCallback(() => {
    if (!userRef.current) return;
    say('☁ Chờ đồng bộ…');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => doSync.current(false), 800);
  }, []);

  // a practice or exam attempt saved or deleted here is pushed like any other local edit
  useEffect(() => subscribeAttempts((fromServer) => !fromServer && scheduleSync()), [scheduleSync]);
  // so is a new XP event or a settings change
  useEffect(() => subscribeActivity((fromServer) => !fromServer && scheduleSync()), [scheduleSync]);
  useEffect(() => subscribeSettings((fromServer) => !fromServer && scheduleSync()), [scheduleSync]);

  useEffect(() => {
    let cancelled = false;
    // never leave the app on the loading screen because of a slow server
    const giveUp = setTimeout(() => setReady(true), 8000);
    (async () => {
      try {
        const boot = getBoot(); // main.jsx already asked /api/me before the first render
        const r = boot ? { ok: true, data: { user: boot.user } } : await api('GET', '/api/me');
        if (cancelled || !r.ok || !r.data || !('user' in r.data)) return; // no backend: stay local-only
        setAvailable(true);
        setUser(r.data.user);
        if (r.data.user) {
          doSync.current(true);
          return;
        }
      } catch {
        /* offline or no backend */
      }
      if (!cancelled) setReady(true);
    })();
    const onOnline = () => userRef.current && doSync.current(false);
    const onVisible = () => {
      if (!userRef.current) return;
      // hidden: nothing is kept in the browser, so send whatever is waiting before the page may be closed
      clearTimeout(timer.current);
      doSync.current(false);
    };
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      clearTimeout(giveUp);
      clearTimeout(timer.current);
      clearTimeout(retry.current);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // Returns an error message, or null on success.
  const authenticate = useCallback(async (mode, body) => {
    try {
      const r = await api('POST', mode === 'register' ? '/api/register' : '/api/login', body);
      if (!r.ok) return (r.data && r.data.error) || 'Có lỗi xảy ra, thử lại sau.';
      setUser(r.data.user);
      say('');
      await joinAccount(); // from now on nothing of this account is kept in the browser
      doSync.current(true); // pull this account's progress and push what the guest had
      return null;
    } catch {
      return 'Không kết nối được máy chủ.';
    }
  }, []);

  const logout = useCallback(async () => {
    clearTimeout(timer.current);
    clearTimeout(retry.current);
    if (userRef.current) {
      // Push everything unsent, including edits made while a sync was in flight. If that fails,
      // stay signed in rather than wipe progress that never reached the server.
      let ok = await doSync.current(false);
      while (syncing.current) ok = await run.current;
      if (!ok && userRef.current) {
        say('⚠️ Chưa đồng bộ được tiến độ nên chưa đăng xuất. Hãy thử lại khi có mạng.', true);
        return;
      }
    }
    await flushPrefs(); // saved preferences and drafts, while still signed in
    await unsubscribeThisDevice(); // while still signed in, so the server row goes too
    try {
      await api('POST', '/api/logout', {});
    } catch {
      /* cookie expires on its own */
    }
    setUser(null);
    say('');
    leaveServerMode(); // back to guest storage, with nothing of the account left in memory
    deps.current.clearMarks(); // do not leave this account's progress on a shared browser
    clearAttempts();
    clearActivity();
    clearSettings();
    saveSeen({ badges: [], level: 0, started: false });
    deps.current.onReplaced();
  }, []);

  return {
    available,
    ready,
    user,
    statusText: status.text || (user ? '' : LOCAL_ONLY),
    statusWarn: status.warn,
    authenticate,
    logout,
    scheduleSync,
  };
}
