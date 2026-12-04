// The store keeps localStorage for guests and memory + /api/prefs for a signed-in learner. Node has neither
// localStorage nor a server, so both are stubbed.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { enterServerMode, flushPrefs, inServerMode, leaveServerMode, store } from '../src/store.js';

let ls;
let calls;
beforeEach(() => {
  leaveServerMode();
  const m = new Map();
  ls = {
    m,
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
  Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true, writable: true });
  calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, method: init.method, body: JSON.parse(init.body) });
    return { ok: true, status: 200, json: async () => ({}) };
  };
});

test('a guest uses localStorage', () => {
  store.setItem('hsk4_filter', 'r');
  assert.equal(ls.getItem('hsk4_filter'), 'r');
  assert.equal(store.getItem('hsk4_filter'), 'r');
  store.removeItem('hsk4_filter');
  assert.equal(store.getItem('hsk4_filter'), null);
});

test('signing in moves the guest\'s data out of the browser and keeps the account\'s preferences', () => {
  ls.setItem('hsk4_marks_v1', '{"a":1}');
  ls.setItem('hsk4_filter', 'r');
  ls.setItem('hsk4_listen_rate', '0.8');
  ls.setItem('other_site_key', 'x');
  enterServerMode({ hsk4_filter: 'k' });
  assert.ok(inServerMode());
  assert.equal(ls.getItem('hsk4_marks_v1'), null);
  assert.equal(ls.getItem('hsk4_filter'), null);
  assert.equal(ls.getItem('other_site_key'), 'x'); // not ours
  assert.equal(store.getItem('hsk4_marks_v1'), '{"a":1}');
  assert.equal(store.getItem('hsk4_filter'), 'k'); // the account's value wins
  assert.equal(store.getItem('hsk4_listen_rate'), '0.8'); // the guest's, new to the account
});

test('a signed-in change stays out of localStorage and is saved to /api/prefs', async () => {
  enterServerMode({});
  store.setItem('hsk4_games_sfx', 'off');
  store.setItem('hsk4_marks_v1', '{}'); // synced by its own route: not sent here
  store.removeItem('hsk4_filter');
  assert.equal(ls.m.size, 0);
  assert.equal(await flushPrefs(), true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/prefs');
  assert.equal(calls[0].method, 'PUT');
  assert.deepEqual(calls[0].body, { prefs: { hsk4_games_sfx: 'off', hsk4_filter: null } });
  assert.equal(await flushPrefs(), true);
  assert.equal(calls.length, 1); // nothing left to send
});

test('a failed save is kept for the next try', async () => {
  enterServerMode({});
  store.setItem('hsk4_games_sfx', 'on');
  globalThis.fetch = async () => ({ ok: false, status: 500, json: async () => ({}) });
  assert.equal(await flushPrefs(), false);
  globalThis.fetch = async (url, init) => ((calls.push(JSON.parse(init.body)), { ok: true, status: 200 }));
  assert.equal(await flushPrefs(), true);
  assert.deepEqual(calls[0], { prefs: { hsk4_games_sfx: 'on' } });
  leaveServerMode();
});

test('signing out forgets the account\'s data', () => {
  enterServerMode({ hsk4_filter: 'k' });
  store.setItem('hsk4_marks_v1', '{"a":1}');
  leaveServerMode();
  assert.equal(inServerMode(), false);
  assert.equal(store.getItem('hsk4_filter'), null);
  assert.equal(ls.m.size, 0);
});
