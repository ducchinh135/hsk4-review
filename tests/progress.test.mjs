// Unit tests for XP, streaks, quests, the tree and badges. Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BADGES, QUESTS, XP, badgesOf, pickQuests, questProgress, runXp, streakOf, treeOf } from '../src/progress.js';

test('runXp(): 2 per right answer, +5 finished, +5 perfect (5+ answers), +3 per 5 right in a row', () => {
  const T = true, F = false;
  assert.deepEqual(runXp([T, F, T], { finished: false }), { xp: 4, nCorrect: 2, nTotal: 3, perfect: false });
  assert.deepEqual(runXp([T, F, T], { finished: true }), { xp: 9, nCorrect: 2, nTotal: 3, perfect: false });
  // 5 right: 10 + streak 3 + finish 5 + perfect 5
  assert.equal(runXp([T, T, T, T, T], { finished: true }).xp, 23);
  assert.equal(runXp([T, T, T, T, T], { finished: true }).perfect, true);
  // 10 right in a row: two streak bonuses
  assert.equal(runXp(Array(10).fill(T), { finished: false }).xp, 26);
  // a miss restarts the run of right answers
  assert.equal(runXp([T, T, T, T, F, T, T, T, T, T], { finished: false }).xp, 18 + 3);
  // perfect needs at least 5 answers
  assert.equal(runXp([T, T], { finished: true }).perfect, false);
  assert.equal(runXp([], { finished: true }).xp, 0);
});

test('XP table matches the spec', () => {
  assert.deepEqual(
    [XP.right, XP.finish, XP.perfect, XP.streak5, XP.card, XP.cardCap, XP.meteor, XP.real, XP.realPass, XP.quests, XP.studied],
    [2, 5, 5, 3, 1, 30, 1, 30, 20, 10, 10]
  );
});

const days = (list, xp = 20) => Object.fromEntries(list.map((d) => [d, xp]));

test('streakOf(): consecutive study days up to today, or to yesterday while today is not yet studied', () => {
  assert.deepEqual(streakOf(days([8, 9, 10]), 10), { streak: 3, freezes: 0, longest: 3, studiedToday: true, frozen: [] });
  const s = streakOf(days([8, 9]), 10);
  assert.equal(s.streak, 2);
  assert.equal(s.studiedToday, false);
  assert.equal(streakOf({ 9: 9, 10: 5 }, 10).streak, 0, 'under 10 XP is not a study day');
  assert.equal(streakOf({}, 10).streak, 0);
});

test('streakOf(): a missed day with a freeze keeps the streak, without one it breaks', () => {
  const week = [1, 2, 3, 4, 5, 6, 7];
  const kept = streakOf(days([...week, 9, 10]), 10); // day 8 missed, a freeze earned on day 7
  assert.equal(kept.streak, 9);
  assert.deepEqual(kept.frozen, [8]);
  assert.equal(kept.freezes, 0);
  const broken = streakOf(days([1, 2, 3, 5, 6]), 6); // day 4 missed, no freeze yet
  assert.equal(broken.streak, 2);
  assert.equal(broken.longest, 3);
});

test('streakOf(): three missed days with two freezes break the streak; never more than two freezes', () => {
  const d14 = Array.from({ length: 14 }, (_, i) => i + 1);
  assert.equal(streakOf(days(d14), 14).freezes, 2);
  const d21 = Array.from({ length: 21 }, (_, i) => i + 1);
  assert.equal(streakOf(days(d21), 21).freezes, 2, 'capped at 2');
  const gap = streakOf(days([...d14, 18]), 18); // 15, 16, 17 missed
  assert.equal(gap.streak, 1);
  assert.equal(gap.freezes, 0);
  assert.equal(gap.longest, 14);
  const two = streakOf(days([...d14, 17]), 17); // 15, 16 missed: both freezes used
  assert.equal(two.streak, 15);
  assert.deepEqual(two.frozen, [15, 16]);
});

test('pickQuests(): three different quests, the same for the same day and user', () => {
  const a = pickQuests(100, 'an');
  assert.equal(a.length, 3);
  assert.equal(new Set(a.map((q) => q.id)).size, 3);
  assert.deepEqual(pickQuests(100, 'an'), a);
  const many = new Set();
  for (let d = 0; d < 30; d++) many.add(pickQuests(d, 'an').map((q) => q.id).join());
  assert.ok(many.size > 5, 'varies from day to day');
  assert.ok(QUESTS.length >= 6);
});

test('questProgress() counts the day\'s events toward each quest', () => {
  const ev = [
    { kind: 'vocab', xp: 23, nCorrect: 5, nTotal: 5 },
    { kind: 'card', xp: 12, nCorrect: 12, nTotal: 12 },
    { kind: 'listening', xp: 10, nCorrect: 4, nTotal: 6 },
    { kind: 'game', xp: 3, nCorrect: 3, nTotal: 3 },
  ];
  const byId = Object.fromEntries(questProgress(QUESTS, ev).map((q) => [q.id, q]));
  assert.equal(byId.xp30.done, 48);
  assert.equal(byId.xp30.complete, true);
  assert.equal(byId.correct15.done, 9, 'cards and games do not count as answered questions');
  assert.equal(byId.cards20.done, 12);
  assert.equal(byId.listen10.done, 6);
  assert.equal(byId.perfect1.done, 1);
  assert.equal(byId.game1.done, 1);
  assert.equal(byId.reading1.done, 0);
  assert.ok(Object.values(byId).every((q) => q.done <= q.target || q.complete));
});

test('treeOf(): level by leaves, fruits, watered when the goal is met, yellow after 4 days without study', () => {
  const base = { fruits: 0, dayXp: { 10: 60 }, today: 10, goal: 50 };
  const lv = (leaves) => treeOf({ ...base, leaves }).level;
  assert.deepEqual([0, 1, 49, 50, 150, 300, 499, 500, 620].map(lv), [0, 1, 1, 2, 3, 4, 4, 5, 5]);
  assert.equal(treeOf({ ...base, leaves: 3 }).name, 'Mầm');
  assert.equal(treeOf({ ...base, leaves: 3 }).watered, true);
  assert.equal(treeOf({ ...base, leaves: 3, goal: 100 }).watered, false);
  assert.equal(treeOf({ ...base, leaves: 3, dayXp: { 7: 20 } }).wilted, false);
  assert.equal(treeOf({ ...base, leaves: 3, dayXp: { 6: 20 } }).wilted, true);
  assert.equal(treeOf({ ...base, leaves: 3, dayXp: {} }).wilted, false, 'a new learner is not wilted');
  assert.equal(treeOf({ ...base, leaves: 70 }).next, 150);
});

test('badgesOf() earns each badge from the numbers', () => {
  const none = badgesOf({ longest: 0, known: 0, totalWords: 620, realSubmitted: 0, best300: 0, perfectRuns: 0, goalDays: 0, treeLevel: 0 });
  assert.equal(none.length, 0);
  const some = badgesOf({ longest: 7, known: 150, totalWords: 620, realSubmitted: 1, best300: 190, perfectRuns: 10, goalDays: 7, treeLevel: 2 });
  for (const id of ['streak3', 'streak7', 'known50', 'known150', 'real1', 'real180', 'perfect1', 'perfect10', 'goal7']) assert.ok(some.includes(id), id);
  for (const id of ['streak30', 'known300', 'knownAll', 'real250', 'tree5']) assert.ok(!some.includes(id), id);
  assert.ok(badgesOf({ longest: 0, known: 620, totalWords: 620, realSubmitted: 0, best300: 0, perfectRuns: 0, goalDays: 0, treeLevel: 5 }).includes('knownAll'));
  assert.ok(BADGES.every((b) => b.id && b.label && b.how));
});

import { planRun } from '../src/progress.js';

const ids = () => {
  let n = 0;
  return () => 'id' + n++;
};
const plan = (over) => planRun({ day: 7, todayEvents: [], quests: QUESTS.slice(0, 3), newId: ids(), finished: true, results: [], ...over });

test('planRun(): one event for a run, with its kind, XP and counts', () => {
  const [e, ...rest] = plan({ kind: 'grammar', results: [true, false, true] });
  assert.deepEqual(e, { id: 'id0', day: 7, kind: 'grammar', xp: 9, nCorrect: 2, nTotal: 3 });
  assert.equal(rest.length, 0);
  assert.deepEqual(plan({ kind: 'grammar', results: [] }), [], 'nothing answered, nothing recorded');
});

test('planRun(): card XP is 1 per card plus the finish bonus, never past 30 a day', () => {
  assert.equal(plan({ kind: 'card', results: Array(20).fill(true) })[0].xp, 25);
  const used = [{ id: 'a', kind: 'card', xp: 25, nCorrect: 20, nTotal: 20 }];
  assert.equal(plan({ kind: 'card', results: Array(20).fill(true), todayEvents: used })[0].xp, 5);
  const full = [{ id: 'a', kind: 'card', xp: 30, nCorrect: 25, nTotal: 25 }];
  const [e] = plan({ kind: 'card', results: Array(20).fill(true), todayEvents: full });
  assert.equal(e.xp, 0, 'still recorded (counts toward the card quest) but worth nothing');
  assert.equal(e.nTotal, 20);
});

test('planRun(): meteors are 1 XP each, a real exam 30 (+20 from 180/300)', () => {
  assert.equal(plan({ kind: 'game', hits: 12, results: [] })[0].xp, 17);
  assert.equal(plan({ kind: 'exam-real', score300: 175, results: Array(85).fill(true) })[0].xp, 30);
  assert.equal(plan({ kind: 'exam-real', score300: 180, results: Array(85).fill(true) })[0].xp, 50);
});

test('planRun(): finishing the third quest adds the +10 bonus once a day', () => {
  const quests = [QUESTS.find((q) => q.id === 'xp30'), QUESTS.find((q) => q.id === 'perfect1'), QUESTS.find((q) => q.id === 'game1')];
  const before = [{ id: 'g', kind: 'game', xp: 7, nCorrect: 1, nTotal: 1 }];
  const out = plan({ kind: 'vocab', results: Array(5).fill(true), todayEvents: before, quests });
  assert.equal(out.length, 2);
  assert.deepEqual(out[1], { id: 'quests-7', day: 7, kind: 'bonus', xp: 10, nCorrect: 0, nTotal: 0 });
  const again = plan({ kind: 'vocab', results: Array(5).fill(true), todayEvents: [...before, ...out], quests });
  assert.equal(again.length, 1);
});

test('planRun(): a run worth more than 100 XP is split into events of at most 100 (the server limit)', () => {
  const out = plan({ kind: 'exam', results: Array(45).fill(true), finished: false });
  const total = runXp(Array(45).fill(true), { finished: false }).xp;
  assert.ok(total > 100);
  assert.ok(out.every((e) => e.xp <= 100 && e.xp >= 0));
  assert.equal(out.reduce((n, e) => n + e.xp, 0), total);
  assert.equal(out[0].nTotal, 45);
  assert.equal(out.reduce((n, e) => n + e.nTotal, 0), 45, 'counts once');
  assert.equal(new Set(out.map((e) => e.id)).size, out.length);
});

test('planRun(): the rest of a run whose first part (with a mistake) was saved early earns no perfect bonus', () => {
  const full = plan({ kind: 'vocab', results: Array(5).fill(true) })[0].xp;
  assert.equal(plan({ kind: 'vocab', results: Array(5).fill(true), noPerfect: true })[0].xp, full - XP.perfect);
});

test('planRun(): finishing a run whose answers were all saved earlier still earns the finish bonus', () => {
  const [e] = plan({ kind: 'vocab', results: [], earlier: 4 });
  assert.equal(e.xp, XP.finish);
  assert.equal(e.nTotal, 0);
});
