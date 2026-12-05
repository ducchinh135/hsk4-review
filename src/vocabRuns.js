// The last practice run of each exercise type in each lesson, shown on the lesson page as the status of its
// study modes: { [lesson]: { [type]: { score, answered, n, at } } }. No React, so Node tests can use it.
import { store } from './store.js';

const KEY = 'hsk4_vocab_runs';

function loadAll() {
  try {
    const all = JSON.parse(store.getItem(KEY) || '{}');
    return all && typeof all === 'object' && !Array.isArray(all) ? all : {};
  } catch {
    return {};
  }
}

export const loadVocabRuns = (lesson) => {
  const runs = loadAll()[lesson];
  return runs && typeof runs === 'object' ? runs : {};
};

// Keep a finished run (at least one question answered).
export function saveVocabRun(lesson, type, { score, answered, n }, at = Date.now()) {
  if (!answered) return null;
  const all = loadAll();
  const run = { score, answered, n, at };
  all[lesson] = { ...(all[lesson] || {}), [type]: run };
  try {
    store.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable: the run is just not remembered */
  }
  return run;
}
