// Per-user settings kept in localStorage and synced to the account (last write wins by updatedAt), and the
// list of badges and tree level already celebrated (this device only).
import { DEFAULT_GOAL, GOALS } from './progress.js';
import { store } from './store.js';

const KEY = 'hsk4_settings_v1';
const SEEN_KEY = 'hsk4_seen_v1';
const listeners = new Set();
let memory = null;

// goal: daily XP goal; goalChosen: the learner picked it (the first-visit dialog is not shown again);
// examDate: 'YYYY-MM-DD' or ''.
export const DEFAULT_SETTINGS = { goal: DEFAULT_GOAL, goalChosen: false, examDate: '' };

export function cleanSettings(data) {
  const d = data && typeof data === 'object' ? data : {};
  return {
    goal: GOALS.some(([g]) => g === d.goal) ? d.goal : DEFAULT_GOAL,
    goalChosen: d.goalChosen === true,
    examDate: typeof d.examDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.examDate) ? d.examDate : '',
  };
}

export function loadSettings() {
  try {
    const v = JSON.parse(store.getItem(KEY));
    if (v && v.data) return { data: cleanSettings(v.data), updatedAt: v.updatedAt || 0 };
  } catch {
    /* fall through */
  }
  return memory || { data: { ...DEFAULT_SETTINGS }, updatedAt: 0 };
}

function write(v, fromServer) {
  memory = v;
  try {
    store.setItem(KEY, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((cb) => cb(fromServer));
}

export const saveSettings = (patch) => write({ data: cleanSettings({ ...loadSettings().data, ...patch }), updatedAt: Math.max(Date.now(), loadSettings().updatedAt + 1) }, false);

// The server's answer to a PUT: keep it when it is newer than what is here.
export function mergeServerSettings(server) {
  const local = loadSettings();
  if (server && server.data && server.updatedAt > local.updatedAt) write({ data: cleanSettings(server.data), updatedAt: server.updatedAt }, true);
}

export const clearSettings = () => write({ data: { ...DEFAULT_SETTINGS }, updatedAt: 0 }, true);

export function subscribeSettings(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

// { badges: [ids], level, started } — `started` false until the first visit after Part 2 is recorded.
export function loadSeen() {
  try {
    const v = JSON.parse(store.getItem(SEEN_KEY));
    if (v && Array.isArray(v.badges)) return { badges: v.badges, level: v.level || 0, started: !!v.started };
  } catch {
    /* fall through */
  }
  return { badges: [], level: 0, started: false };
}
export function saveSeen(v) {
  try {
    store.setItem(SEEN_KEY, JSON.stringify(v));
  } catch {
    /* storage unavailable: celebrations may repeat */
  }
}
