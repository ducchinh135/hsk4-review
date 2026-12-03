// Unit tests for the local XP event store and how it folds in the server's totals. Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addEvents, dayXpOf, emptyActivity, eventsToPush, markSent, mergeServerSummary, mergeServerToday, perfectOf, todayEventsOf, totalXpOf } from '../src/activity.js';

const e = (id, day, xp, over = {}) => ({ id, day, kind: 'vocab', xp, nCorrect: 1, nTotal: 1, ...over });

test('local only: XP per day and total come from the events recorded here', () => {
  let s = addEvents(emptyActivity(), [e('a', 10, 12), e('b', 10, 3), e('c', 11, 5)]);
  assert.deepEqual(dayXpOf(s), { 10: 15, 11: 5 });
  assert.equal(totalXpOf(s), 20);
  assert.deepEqual(eventsToPush(s).map((x) => x.id), ['a', 'b', 'c']);
});

test('with an account: the server totals plus the events not sent yet, never both copies of a sent one', () => {
  let s = addEvents(emptyActivity(), [e('a', 10, 12), e('b', 11, 3)]);
  s = markSent(s, ['a', 'b']);
  // the server has a and b plus 7 XP from another device on day 10
  s = mergeServerSummary(s, { days: [[10, 19], [11, 3]], total: 22, perfect: 2 });
  s = addEvents(s, [e('c', 11, 4)]);
  assert.deepEqual(dayXpOf(s), { 10: 19, 11: 7 });
  assert.equal(totalXpOf(s), 26);
  assert.deepEqual(eventsToPush(s).map((x) => x.id), ['c']);
  assert.equal(perfectOf(s), 2);
});

test('perfect runs counted locally and on top of the server count', () => {
  let s = addEvents(emptyActivity(), [e('p', 5, 23, { nCorrect: 5, nTotal: 5 }), e('k', 5, 9, { kind: 'card', nCorrect: 9, nTotal: 9 })]);
  assert.equal(perfectOf(s), 1);
  s = mergeServerSummary(markSent(s, ['p', 'k']), { days: [[5, 32]], total: 32, perfect: 1 });
  s = addEvents(s, [e('q', 5, 23, { nCorrect: 6, nTotal: 6 })]);
  assert.equal(perfectOf(s), 2);
});

test('today\'s events: local ones and the server\'s ones for that day, each id once', () => {
  let s = addEvents(emptyActivity(), [e('a', 10, 12), e('old', 9, 4)]);
  s = mergeServerToday(s, 10, [e('a', 10, 12), e('z', 10, 6)]);
  assert.deepEqual(todayEventsOf(s, 10).map((x) => x.id).sort(), ['a', 'z']);
  assert.deepEqual(todayEventsOf(s, 11), []);
});

test('the queue survives only what the server has not confirmed', () => {
  let s = addEvents(emptyActivity(), [e('a', 1, 1), e('b', 1, 1), e('c', 1, 1)]);
  s = markSent(s, ['a', 'c']);
  assert.deepEqual(eventsToPush(s).map((x) => x.id), ['b']);
  assert.equal(eventsToPush(addEvents(s, Array.from({ length: 300 }, (_, i) => e('n' + i, 1, 1)))).length, 200);
});

test('unsent events are never dropped from the queue, however many', () => {
  const s = addEvents(emptyActivity(), Array.from({ length: 3500 }, (_, i) => e('q' + i, 1, 1)));
  assert.equal(s.queue.length, 3500);
});
