// Turns the raw HSK 4 (3.0) test JSON in data-raw/dragontest/exam-N.json into the compact
// src/data/exams/hsk3-NN.json the app reads.
//   node scripts/build-exam3.mjs
// Audio and pictures are saved on this site (public/audio/exam3/tNN/qQQ.mp3 for a question, pQQ.mp3 for the passage
// clip that starts at question QQ; public/img/exam3/tNN/wQQ.<ext>). The map from the source URLs to those paths is written
// to data-raw/dragontest/media.json, which scripts/fetch-exam3-media.mjs downloads.
// A listening/reading question is { no, part, point, options, answer, ... }; a matching blank (reading parts 1
// and 3) belongs to a group that shares one word bank (and, in part 3, one passage with numbered blanks).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const RAW = path.join(ROOT, 'data-raw/dragontest');
const OUT = path.join(ROOT, 'src/data/exams');
const L = 'ABCDEF';
const media = {}; // source URL -> path under public/
const pad = (n) => String(n).padStart(2, '0');
const num = (q) => Number(String(q.question).replace(/\D/g, ''));
const part = (q) => Number(/Part (\d)/.exec(q.partLabel)[1]);
const clean = (s) => String(s || '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').trim();
// Test text: blanks and numbered blanks use full-width brackets throughout (some tests have ASCII ones), and
// the spaces the source leaves after Chinese punctuation go.
const zh = (s) =>
  clean(s)
    .replace(/\(\s*(\d*)\s*\)/g, (_, d) => (d ? `（${d}）` : '（ ）'))
    .replace(/（\s*(\d+)\s*）/g, '（$1）')
    .replace(/([，。！？；：、”）])[ \t]+/g, '$1')
    .replace(/[ \t]+([，。！？；：、])/g, '$1');
// the listening script is kept; the line that repeats the right answer is dropped
const transcript = (s) => zh(s).replace(/^Phụ đề:\s*/, '').replace(/\n*Đáp án:.*$/s, '').trim();
const sample = (s) => zh(s).replace(/^Bài mẫu\s*[:：]\s*/, '').replace(/\s*\n\s*/g, '\n');

for (let n = 1; n <= 10; n++) {
  const j = JSON.parse(fs.readFileSync(path.join(RAW, `exam-${n}.json`), 'utf8')).data;
  const listening = [];
  const reading = [];
  const writing = [];
  const local = (url, rel) => {
    media[url] = media[url] || rel;
    return '/' + media[url];
  };
  for (const q of j.questions) {
    const no = num(q);
    if (q.section === 'LISTENING') {
      const o = {
        no,
        part: part(q),
        point: q.point,
        audio: local(q.audioUrl, `audio/exam3/t${pad(n)}/q${pad(no)}.mp3`),
        ...(q.listeningPassageAudioUrl ? { passageAudio: local(q.listeningPassageAudioUrl, `audio/exam3/t${pad(n)}/p${pad(no)}.mp3`) } : {}),
        options: ['A', 'B', 'C', 'D'].map((k) => q['contentAnswer' + k]),
        answer: 'ABCD'.indexOf(q.correctAnswer),
        transcript: transcript(q.explain),
      };
      listening.push(o);
    } else if (q.section === 'READING' && q.type === 'TN') {
      reading.push({
        no,
        part: part(q),
        kind: 'choice',
        point: q.point,
        text: zh(q.contentQuestions),
        options: ['A', 'B', 'C', 'D'].map((k) => q['contentAnswer' + k]),
        answer: 'ABCD'.indexOf(q.correctAnswer),
        explain: clean(q.explain),
      });
    } else if (q.section === 'READING' && q.type === 'MT') {
      reading.push({
        no,
        part: part(q),
        kind: 'match',
        point: q.point,
        group: q.matchGroup,
        words: q.mtOptions,
        text: zh(q.contentQuestions),
        ...(q.matchPrompt ? { passage: zh(q.matchPrompt) } : {}),
        answer: L.indexOf(q.correctAnswer),
        explain: clean(q.explain),
      });
    } else if (q.section === 'WRITING') {
      writing.push({
        no,
        part: part(q),
        kind: part(q) === 1 ? 'sentence' : 'essay',
        point: q.point,
        prompt: zh(q.contentQuestions).replace(/\s+/g, ' '),
        ...(q.imageUrl ? { image: local(q.imageUrl, `img/exam3/t${pad(n)}/w${pad(no)}${path.extname(new URL(q.imageUrl).pathname) || '.jpg'}`) } : {}),
        sample: sample(q.explain),
      });
    }
  }
  const out = { test: n, code: j.title.code, minutes: j.skillTimes, listening, reading, writing };
  fs.writeFileSync(path.join(OUT, `hsk3-${String(n).padStart(2, '0')}.json`), JSON.stringify(out) + '\n');
  console.log(`hsk3-${String(n).padStart(2, '0')}.json`, listening.length, reading.length, writing.length);
}
fs.writeFileSync(path.join(RAW, 'media.json'), JSON.stringify(media, null, 1) + '\n');
console.log(Object.keys(media).length, 'media files to fetch (node scripts/fetch-exam3-media.mjs)');
