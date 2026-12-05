import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { TESTS3, test3ByNo, blocks3, gradeSection3, gradeTest3, hanCount3, PASS3 } from '../src/exam3.js';
import { matchRoute, sectionOf } from '../src/routes.js';

test('ten tests, each with 32 listening, 32 reading and 6 writing questions in order', () => {
  assert.equal(TESTS3.length, 10);
  TESTS3.forEach((t, i) => {
    assert.equal(t.test, i + 1);
    assert.deepEqual([t.listening.length, t.reading.length, t.writing.length], [32, 32, 6]);
    const nos = [...t.listening, ...t.reading, ...t.writing].map((q) => q.no);
    assert.deepEqual(nos, Array.from({ length: 70 }, (_, k) => k + 1), 'test ' + t.test);
  });
});

test('every section is worth 100 points', () => {
  for (const t of TESTS3) for (const s of ['listening', 'reading', 'writing']) assert.equal(gradeSection3(t, s).total, 100, `${t.test} ${s}`);
});

test('listening questions have audio, four options and an answer among them', () => {
  for (const t of TESTS3) {
    for (const q of t.listening) {
      assert.match(q.audio, new RegExp(`^/audio/exam3/t${String(t.test).padStart(2, '0')}/q\\d+\\.mp3$`), `${t.test}/${q.no}`);
      assert.equal(q.options.length, 4);
      assert.ok(q.options.every((o) => o && o.trim()), `${t.test}/${q.no} option empty`);
      assert.ok(q.answer >= 0 && q.answer < 4);
      assert.ok(q.transcript.length > 0);
      assert.ok(!/Đáp án/.test(q.transcript));
    }
    // questions 20-32 share a passage clip with the others of their group
    assert.ok(t.listening.filter((q) => q.passageAudio).every((q) => q.no >= 20));
  }
});

test('reading: choices have four options, matching blanks share a bank and the answer is in it', () => {
  for (const t of TESTS3) {
    for (const q of t.reading) {
      if (q.kind === 'choice') {
        assert.equal(q.options.length, 4);
        assert.ok(q.text && q.options.every(Boolean), `${t.test}/${q.no}`);
        assert.ok(q.answer >= 0 && q.answer < 4);
      } else {
        assert.equal(q.kind, 'match');
        assert.ok(q.answer >= 0 && q.answer < q.words.length, `${t.test}/${q.no}`);
        assert.ok(q.words.every(Boolean));
        // part 3: the passage has the numbered blank of the question
        if (q.passage) assert.ok(q.passage.includes(`（${q.no}）`), `${t.test}/${q.no} blank`);
        else assert.ok(q.text.includes('（'), `${t.test}/${q.no} text`);
      }
    }
    // the four matching groups of a test: 33-37, 38-42, 58-60, 61-64 (each its own bank)
    const groups = blocks3(t, 'reading').filter((b) => b[0].kind === 'match').map((b) => b.map((q) => q.no));
    assert.deepEqual(groups, [[33, 34, 35, 36, 37], [38, 39, 40, 41, 42], [58, 59, 60], [61, 62, 63, 64]], 'test ' + t.test);
    for (const b of blocks3(t, 'reading')) if (b[0].kind === 'match') assert.ok(b.every((q) => q.words.join('|') === b[0].words.join('|')));
  }
});

test('writing: 65-69 are a word and a picture, 70 is the essay; each has a sample', () => {
  for (const t of TESTS3) {
    t.writing.forEach((q, i) => {
      assert.equal(q.kind, i < 5 ? 'sentence' : 'essay');
      assert.ok(q.sample.length > 5, `${t.test}/${q.no}`);
      if (i < 5) assert.match(q.image, /^\/img\/exam3\/t\d+\/w\d+\.\w+$/);
    });
    assert.ok(hanCount3(t.writing[5].sample) >= 80, `sample essay of test ${t.test}`);
  }
});

test('gradeTest3() adds the points of right answers and writing marked "ok"', () => {
  const t = test3ByNo(1);
  const answers = {};
  for (const q of [...t.listening, ...t.reading]) answers[q.no] = q.answer;
  const all = gradeTest3(t, answers, { 65: 'ok', 66: 'ok', 67: 'ok', 68: 'ok', 69: 'ok', 70: 'ok' });
  assert.equal(all.total, 300);
  assert.equal(all.pass, true);
  const none = gradeTest3(t, {}, {});
  assert.equal(none.total, 0);
  assert.equal(none.pass, false);
  // listening only: 100 of 300 is below the pass mark
  const l = {};
  for (const q of t.listening) l[q.no] = q.answer;
  const g = gradeTest3(t, l, {});
  assert.equal(g.listening.score, 100);
  assert.equal(g.total, 100);
  assert.ok(g.total < PASS3);
  // a wrong pick scores nothing
  assert.equal(gradeSection3(t, 'listening', { 1: (t.listening[0].answer + 1) % 4 }).byNo[1], false);
});

test('/exam3 routes: the list, a test page, a room per part, anything unknown goes to the list', () => {
  assert.deepEqual(matchRoute('/exam3'), { page: 'exam3', params: {}, path: '/exam3' });
  assert.deepEqual(matchRoute('/exam3/4'), { page: 'exam3-test', params: { test: 4 }, path: '/exam3/4' });
  assert.deepEqual(matchRoute('/exam3/07'), { page: 'exam3-test', params: { test: 7 }, path: '/exam3/7' });
  for (const part of ['full', 'listening', 'reading', 'writing']) assert.deepEqual(matchRoute('/exam3/2/' + part), { page: 'exam3-run', params: { test: 2, part }, path: '/exam3/2/' + part });
  for (const p of ['/exam3/0', '/exam3/11', '/exam3/x', '/exam3/2/y', '/exam3/2/full/x']) assert.deepEqual(matchRoute(p), { page: 'exam3', params: {}, path: '/exam3' });
  for (const p of ['exam3', 'exam3-test', 'exam3-run']) assert.equal(sectionOf(p), 'exam');
});

test('mistakes: a wrong 3.0 question is a "y:<test>:<no>" mark that lands in the exam tab', async () => {
  const { examKey3, sectionOf3, mmss3 } = await import('../src/exam3.js');
  const { mistakesOf } = await import('../src/mistakes.js');
  assert.equal(examKey3(3, 58), 'y:3:58');
  assert.equal(sectionOf3(test3ByNo(3), 58), 'reading');
  assert.equal(sectionOf3(test3ByNo(3), 5), 'listening');
  assert.equal(sectionOf3(test3ByNo(3), 70), 'writing');
  assert.equal(sectionOf3(test3ByNo(3), 71), null);
  const r = (k) => ({ [k]: { s: 'r', t: 1 } });
  const m = mistakesOf({ ...r('y:3:58'), ...r('y:3:5'), ...r('y:11:1'), ...r('y:3:99'), ...r('y:x:1'), ...r('x:3:58') }, []);
  const links = m.exam.map((x) => x.link);
  assert.ok(links.includes('/exam3/3/reading#q58') && links.includes('/exam3/3/listening#q5'));
  assert.equal(m.exam.length, 2, 'unknown tests and questions, and the 2.0 x:3:58, are skipped');
  assert.deepEqual(m.exam.map((x) => x.key), ['y:3:5', 'y:3:58'], 'by question');
  assert.equal(mmss3(4500), '75:00');
  assert.equal(mmss3(-3), '00:00');
});

test('draft: a test left half way is kept per test and cleared once handed in', async () => {
  const mem = new Map();
  globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const { loadDraft3, saveDraft3, clearDraft3, saveResult3, loadResult3, gradeTest3 } = await import('../src/exam3.js');
  assert.equal(loadDraft3(2), null);
  saveDraft3(2, { mode: 'real', answers: { 1: 2 }, marks: {}, texts: { 70: '你好' }, endAt: 123 });
  assert.deepEqual(loadDraft3(2).answers, { 1: 2 });
  assert.equal(loadDraft3(3), null);
  mem.set('hsk4_exam3_draft_4', '{"mode":"x"}');
  assert.equal(loadDraft3(4), null, 'a draft with an unknown mode is ignored');
  mem.set('hsk4_exam3_draft_5', 'not json');
  assert.equal(loadDraft3(5), null);
  clearDraft3(2);
  assert.equal(loadDraft3(2), null);
  // the best total is kept across attempts
  const t = test3ByNo(1);
  const all = {};
  for (const q of [...t.listening, ...t.reading]) all[q.no] = q.answer;
  saveResult3(1, { answers: all, marks: {}, texts: {} }, gradeTest3(t, all, {}));
  saveResult3(1, { answers: {}, marks: {}, texts: {} }, gradeTest3(t, {}, {}));
  const r = loadResult3(1);
  assert.equal(r.total, 0);
  assert.equal(r.best, 200);
  assert.equal(r.lastReal, undefined);
  saveResult3(1, { answers: all, marks: {}, texts: {}, real: true }, gradeTest3(t, all, {}));
  saveResult3(1, { answers: {}, marks: {}, texts: {}, real: false }, gradeTest3(t, {}, {}));
  const { latestReal3 } = await import('../src/exam3.js');
  assert.deepEqual(latestReal3().latest && [latestReal3().latest.test, latestReal3().latest.total, latestReal3().tested], [1, 200, 1]);
});

test('every audio clip and picture of the 3.0 tests is saved on this site, not linked from elsewhere', () => {
  const files = new Set();
  for (const t of TESTS3) {
    for (const q of t.listening) for (const f of [q.audio, q.passageAudio]) f && files.add(f);
    for (const q of t.writing) q.image && files.add(q.image);
  }
  assert.ok(files.size >= 400, 'about 430 files, got ' + files.size);
  for (const f of files) {
    assert.ok(f.startsWith('/'), f);
    const st = fs.statSync(new URL('../public' + f, import.meta.url));
    assert.ok(st.size > 1000, `${f} is ${st.size} bytes`);
  }
  // 32 question clips per test
  for (const t of TESTS3) assert.equal(new Set(t.listening.map((q) => q.audio)).size, 32);
});

test('parts of a run: the whole test or one section, each with its own minutes, questions, points and pass mark', async () => {
  const { PARTS3, parts3, partSections3, partMinutes3, partCount3, partMax3, partPass3, gradePart3 } = await import('../src/exam3.js');
  const t = test3ByNo(1);
  assert.deepEqual(PARTS3, ['full', 'listening', 'reading', 'writing']);
  assert.deepEqual(partSections3('reading'), ['reading']);
  assert.deepEqual(partSections3('nope'), []);
  assert.equal(partMinutes3(t, 'full'), t.minutes.listening + t.minutes.reading + t.minutes.writing);
  assert.equal(partMinutes3(t, 'listening'), t.minutes.listening);
  assert.deepEqual(['full', 'listening', 'reading', 'writing'].map((p) => partCount3(t, p)), [70, 32, 32, 6]);
  assert.deepEqual([partMax3('full'), partMax3('writing'), partPass3('full'), partPass3('reading')], [300, 100, 180, 60]);
  // parts cover every question once, in order, never across sections
  for (const tt of TESTS3) {
    const ps = parts3(tt);
    assert.deepEqual(ps.flatMap((p) => p.nos), Array.from({ length: 70 }, (_, k) => k + 1));
    for (const p of ps) assert.ok(p.nos.every((no) => tt[p.section].some((q) => q.no === no && q.part === p.part)));
  }
  assert.deepEqual(parts3(t, ['writing']).map((p) => p.section), ['writing', 'writing']);
  const all = Object.fromEntries(t.listening.map((q) => [q.no, q.answer]));
  const g = gradePart3(t, 'listening', all, {});
  assert.deepEqual([g.total, g.max, g.pass], [100, 100, true]);
  assert.equal(gradePart3(t, 'full', all, {}).pass, false, '100/300 does not pass the whole test');
});

test('history: every handed-in run is kept newest first; a section run leaves the whole-test result alone', async () => {
  const mem = new Map();
  globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const { recordAttempt3, remarkAttempt3, history3, loadResult3, gradePart3, loadDraft3, saveDraft3, HISTORY3_MAX } = await import('../src/exam3.js');
  const t = test3ByNo(6);
  const rd = Object.fromEntries(t.reading.map((q) => [q.no, q.answer]));
  const e1 = recordAttempt3(t, { part: 'reading', mode: 'study', answers: { ...rd, 1: 0 }, marks: {}, texts: {} }, gradePart3(t, 'reading', rd, {}));
  assert.deepEqual(Object.keys(e1.answers).map(Number).sort((a, b) => a - b), t.reading.map((q) => q.no), 'only that section\'s answers are kept');
  assert.equal(e1.total, 100);
  assert.equal(loadResult3(6).total, undefined, 'a section run is not the test\'s result');
  // a whole real run becomes the result and the last real exam
  const e2 = recordAttempt3(t, { part: 'full', mode: 'real', answers: rd, marks: {}, texts: { 70: '文' } }, gradePart3(t, 'full', rd, {}));
  assert.deepEqual(history3(6).map((h) => h.part), ['full', 'reading']);
  assert.deepEqual([loadResult3(6).total, loadResult3(6).best], [100, 100]);
  const realAt = loadResult3(6).lastReal.at;
  // writing marked after handing in: graded again in place, the real exam keeps its time
  const marks = Object.fromEntries(t.writing.map((q) => [q.no, 'ok']));
  const again = remarkAttempt3(t, e2.at, marks);
  assert.equal(again.total, 200);
  assert.equal(history3(6).length, 2);
  assert.equal(history3(6)[0].at, e2.at);
  assert.deepEqual([loadResult3(6).total, loadResult3(6).best, loadResult3(6).lastReal.at], [200, 200, realAt]);
  assert.equal(remarkAttempt3(t, 1, marks), null, 'an unknown run');
  // capped
  for (let i = 0; i < HISTORY3_MAX + 3; i++) recordAttempt3(t, { part: 'writing', mode: 'study', answers: {}, marks: {}, texts: {} }, gradePart3(t, 'writing', {}, {}));
  assert.equal(history3(6).length, HISTORY3_MAX);
  // a draft from before parts existed is a whole-test run
  saveDraft3(6, { mode: 'study', answers: {} });
  assert.equal(loadDraft3(6).part, 'full');
  saveDraft3(6, { mode: 'real', part: 'writing', answers: {} });
  assert.equal(loadDraft3(6).part, 'writing');
});
