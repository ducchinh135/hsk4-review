// The HSK 3.0 speaking (说一说) and writing (写一写) prompts of each lesson, with no React so Node tests can use them.
import RAW from './data/output-v3.json' with { type: 'json' };
import { store } from './store.js';

// lesson ('L1') -> { speak, write }, or null when that lesson has no prompts yet.
export const outputOf = (lesson) => RAW[lesson] || null;
export const OUTPUT_LESSONS = Object.keys(RAW);

const isText = (s) => typeof s === 'string' && s.trim() !== '';
const isLine = (l) => l && isText(l.zh) && isText(l.pinyin) && isText(l.vi);

// Every problem in the data, as readable messages; [] when it is valid.
export function validateOutput(data, lessonKeys) {
  const errors = [];
  for (const [lesson, o] of Object.entries(data)) {
    if (!lessonKeys.includes(lesson)) errors.push(`${lesson}: không có trong vocab.json`);
    const { speak, write } = o || {};
    if (!speak?.intro || !Array.isArray(speak.intro.zh) || !isText(speak.intro.vi)) errors.push(`${lesson}: speak.intro cần {zh: [..], vi}`);
    if (!Array.isArray(speak?.prompt) || !speak.prompt.length || !speak.prompt.every((p) => isText(p.zh) && isText(p.vi))) errors.push(`${lesson}: speak.prompt cần các {zh, vi}`);
    if (!Array.isArray(speak?.hint) || !speak.hint.every(isText) || !speak.hint.length) errors.push(`${lesson}: speak.hint cần mảng chuỗi`);
    if (!Array.isArray(speak?.sample) || !speak.sample.length || !speak.sample.every(isLine)) errors.push(`${lesson}: speak.sample cần các {zh, pinyin, vi}`);
    if (!isText(write?.title)) errors.push(`${lesson}: write.title`);
    if (!isText(write?.prompt?.zh) || !isText(write?.prompt?.vi)) errors.push(`${lesson}: write.prompt cần {zh, vi}`);
    if (!Array.isArray(write?.hint) || !write.hint.length || !write.hint.every(isText)) errors.push(`${lesson}: write.hint cần mảng chuỗi`);
    if (!Array.isArray(write?.sample) || !write.sample.length || !write.sample.every(isLine)) errors.push(`${lesson}: write.sample cần các {zh, pinyin, vi}`);
  }
  return errors;
}

// ---------- writing practice ----------

export const WRITE_MIN = 80; // the HSK 3.0 level 4 writing task: at least 80 characters
export const SPEAK_SECONDS = 120; // and the 2-minute speaking task

// Chinese characters in a text (punctuation, digits and Latin letters do not count).
export const countHan = (s) => (String(s).match(/\p{Script=Han}/gu) || []).length;

export const clock = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

const draftKey = (lesson) => 'hsk4_write_' + lesson;

export function loadDraft(lesson) {
  try {
    return store.getItem(draftKey(lesson)) || '';
  } catch {
    return '';
  }
}

export function saveDraft(lesson, text) {
  try {
    if (text) store.setItem(draftKey(lesson), text);
    else store.removeItem(draftKey(lesson));
  } catch {
    /* private mode / quota: the draft just isn't kept */
  }
}
