// XP events recorded on this device, the queue not yet sent to the account, and the account's totals
// from the server. The state functions are pure (unit-tested); the bottom of the file keeps the state in
// localStorage and tells listeners about changes.
import { store } from './store.js';

const RECENT_DAYS = 8; // whole events kept this long, for the daily quests
const PUSH_BATCH = 200;
const isPerfect = (e) => e.nTotal >= 5 && e.nCorrect === e.nTotal && !['card', 'game', 'bonus', 'exam-real'].includes(e.kind);

// days: XP per day recorded here (all time); recent: the last days' events; queue: events the account
// has not confirmed; perfect: perfect runs recorded here; server: the account's totals, once synced.
export const emptyActivity = () => ({ days: {}, recent: [], queue: [], perfect: 0, server: null });

export const newEventId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function addEvents(s, events) {
  const days = { ...s.days };
  for (const e of events) days[e.day] = (days[e.day] || 0) + e.xp;
  const top = Math.max(0, ...events.map((e) => e.day), ...s.recent.map((e) => e.day));
  return {
    ...s,
    days,
    recent: [...s.recent, ...events].filter((e) => e.day > top - RECENT_DAYS),
    queue: [...s.queue, ...events], // never trimmed: unsent XP must not be lost
    perfect: s.perfect + events.filter(isPerfect).length,
  };
}

export const eventsToPush = (s) => s.queue.slice(0, PUSH_BATCH);

export function markSent(s, ids) {
  const sent = new Set(ids);
  return { ...s, queue: s.queue.filter((e) => !sent.has(e.id)) };
}

// { days: [[day, xp], ...], total, perfect } as POST /api/activity answers.
export const mergeServerSummary = (s, { days, total, perfect }) => ({
  ...s,
  server: { ...(s.server || {}), days: Object.fromEntries(days), total, perfect },
});

export const mergeServerToday = (s, day, events) => ({ ...s, server: { ...(s.server || { days: {}, total: 0, perfect: 0 }), today: { day, events } } });

const queueDays = (s) => {
  const out = {};
  for (const e of s.queue) out[e.day] = (out[e.day] || 0) + e.xp;
  return out;
};

// XP per day: the account's totals plus what has not reached it yet, or the local totals without one.
export function dayXpOf(s) {
  if (!s.server) return { ...s.days };
  const out = { ...s.server.days };
  for (const [d, xp] of Object.entries(queueDays(s))) out[d] = (out[d] || 0) + xp;
  return out;
}

export const totalXpOf = (s) => (s.server ? s.server.total + s.queue.reduce((n, e) => n + e.xp, 0) : Object.values(s.days).reduce((n, x) => n + x, 0));
export const perfectOf = (s) => (s.server ? s.server.perfect + s.queue.filter(isPerfect).length : s.perfect);

// The day's events, from this device and (with an account) from the server, each id once.
export function todayEventsOf(s, day) {
  const byId = new Map();
  if (s.server && s.server.today && s.server.today.day === day) for (const e of s.server.today.events) byId.set(e.id, e);
  for (const e of s.recent) if (e.day === day) byId.set(e.id, e);
  return [...byId.values()];
}

// ---- storage
const KEY = 'hsk4_activity_v1';
const listeners = new Set();
let memory = null; // the last state written, for browsers that block storage

export function loadActivity() {
  try {
    const v = JSON.parse(store.getItem(KEY));
    return v && typeof v === 'object' && v.days ? { ...emptyActivity(), ...v } : memory || emptyActivity();
  } catch {
    return memory || emptyActivity();
  }
}

// Replace the stored state with `update(state)` and tell listeners (fromServer: the account sync wrote it).
export function updateActivity(update, fromServer = false) {
  const next = update(loadActivity());
  memory = next;
  try {
    store.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: progress lives for this page only */
  }
  listeners.forEach((cb) => cb(fromServer, next));
  return next;
}

export function subscribeActivity(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export const clearActivity = () => updateActivity(() => emptyActivity(), true);
