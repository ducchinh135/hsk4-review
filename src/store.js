// Where the app remembers things. Not signed in (guest): localStorage, as before. Signed in: nothing stays
// in the browser. Values live in memory for the page and are saved to the account:
//  - SYNCED keys (marks, XP, exam attempts, settings) go through their own sync routes;
//  - every other key (filters, switches, drafts, ...) is sent to /api/prefs a moment after it changes.
// The API is the one of localStorage (getItem / setItem / removeItem) so callers keep working unchanged.

const SYNCED = new Set(['hsk4_marks_v1', 'hsk4_activity_v1', 'hsk4_exam_attempts_v1', 'hsk4_exam_attempts_synced_v1', 'hsk4_settings_v1']);
const ours = (k) => typeof k === 'string' && /^hsk4[_-]/.test(k);
const FLUSH_DELAY = 800;
const RETRY_DELAY = 15000;

let mode = 'local'; // 'local' | 'server'
const mem = new Map();
const dirty = new Map(); // key -> value to save (null = remove)
let timer = null;
let sending = false;

let boot = null; // { available, user }, what /api/me said when the page loaded
export const getBoot = () => boot;
export const inServerMode = () => mode === 'server';

function touch(k, v) {
  if (mode !== 'server' || SYNCED.has(k)) return;
  dirty.set(k, v);
  clearTimeout(timer);
  timer = setTimeout(() => flushPrefs(), FLUSH_DELAY);
}

export const store = {
  getItem(k) {
    if (mode === 'server') return mem.has(k) ? mem.get(k) : null;
    return globalThis.localStorage.getItem(k);
  },
  setItem(k, v) {
    if (mode === 'server') {
      mem.set(k, String(v));
      touch(k, String(v));
      return;
    }
    globalThis.localStorage.setItem(k, v);
  },
  removeItem(k) {
    if (mode === 'server') {
      mem.delete(k);
      touch(k, null);
      return;
    }
    globalThis.localStorage.removeItem(k);
  },
};

// Send the changed preferences. Resolves true when nothing is left to send. `keepalive`: the page is going away.
export async function flushPrefs(keepalive = false) {
  clearTimeout(timer);
  timer = null;
  if (mode !== 'server' || !dirty.size) return true;
  if (sending) return false; // what changed meanwhile is sent when this one ends
  sending = true;
  const batch = [...dirty].slice(0, 60);
  let ok = false;
  let signedOut = false;
  try {
    const res = await fetch('/api/prefs', {
      method: 'PUT',
      credentials: 'same-origin',
      keepalive,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prefs: Object.fromEntries(batch) }),
    });
    ok = res.ok;
    signedOut = res.status === 401;
    if (ok) for (const [k, v] of batch) if (dirty.get(k) === v) dirty.delete(k);
  } catch {
    /* offline: try again below */
  }
  sending = false;
  if (mode === 'server' && dirty.size && !signedOut) timer = setTimeout(() => flushPrefs(), ok ? 0 : RETRY_DELAY);
  return ok && !dirty.size;
}

// Switch to the account's storage. What a guest had in localStorage moves into memory (and is removed from
// the browser); `serverPrefs` are the account's saved preferences, which win over the guest's for the same key.
// Safe to call again (a second sign-in after the session expired).
export function enterServerMode(serverPrefs = {}) {
  if (mode === 'local') {
    try {
      const s = globalThis.localStorage;
      const keys = [];
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i);
        if (ours(k)) keys.push(k);
      }
      for (const k of keys) {
        mem.set(k, s.getItem(k));
        s.removeItem(k);
      }
    } catch {
      /* storage unavailable: nothing to move */
    }
  }
  mode = 'server';
  for (const [k, v] of Object.entries(serverPrefs)) if (ours(k) && !SYNCED.has(k) && !dirty.has(k)) mem.set(k, v);
  // preferences the guest set that the account does not have yet are saved to it
  for (const [k, v] of mem) if (!SYNCED.has(k) && !(k in serverPrefs) && !dirty.has(k)) dirty.set(k, v);
  if (dirty.size) {
    clearTimeout(timer);
    timer = setTimeout(() => flushPrefs(), FLUSH_DELAY);
  }
}

// Back to guest storage (after signing out): nothing of the account stays in memory.
export function leaveServerMode() {
  mode = 'local';
  mem.clear();
  dirty.clear();
  clearTimeout(timer);
  timer = null;
}

// The signed-in account's preferences, then switch to its storage.
export async function joinAccount() {
  let prefs = {};
  try {
    const res = await fetch('/api/prefs', { credentials: 'same-origin' });
    if (res.ok) prefs = ((await res.json()) || {}).prefs || {};
  } catch {
    /* the preferences stay at their defaults */
  }
  enterServerMode(prefs);
}

// Before the app renders: find out whether someone is signed in and, if so, load their preferences.
export async function initStore() {
  try {
    const res = await fetch('/api/me', { credentials: 'same-origin' });
    const data = res.ok ? await res.json() : null;
    if (data && 'user' in data) {
      boot = { available: true, user: data.user };
      if (data.user) await joinAccount();
    }
  } catch {
    /* offline or no backend: guest storage */
  }
  if (typeof window !== 'undefined') {
    const bye = () => flushPrefs(true);
    window.addEventListener('pagehide', bye);
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && bye());
  }
}
