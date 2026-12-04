// Integration tests for the API. Start the dev server first (npm run dev), then: npm test
// Reads INVITE_CODE from .dev.vars, or from the INVITE env var. BASE selects the server.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:8788';
const INVITE = process.env.INVITE || (readFileSync(new URL('../.dev.vars', import.meta.url), 'utf8').match(/^INVITE_CODE=(.*)$/m) || [])[1];
const uname = () => 't' + Math.random().toString(36).slice(2, 10);

async function call(method, path, { body, cookie, headers } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  return { status: res.status, data: await res.json().catch(() => null), cookie: setCookie ? setCookie.split(';')[0] : null, raw: setCookie };
}

async function newUser() {
  const username = uname();
  const r = await call('POST', '/api/register', { body: { username, password: 'password123', invite: INVITE } });
  assert.equal(r.status, 201);
  return { username, cookie: r.cookie, setCookie: r.raw };
}

test('register: rejects bad invite, bad username, short password', async () => {
  assert.equal((await call('POST', '/api/register', { body: { username: uname(), password: 'password123', invite: 'nope' } })).status, 403);
  assert.equal((await call('POST', '/api/register', { body: { username: 'a b', password: 'password123', invite: INVITE } })).status, 400);
  assert.equal((await call('POST', '/api/register', { body: { username: uname(), password: 'short', invite: INVITE } })).status, 400);
});

test('register sets an HttpOnly session cookie; /me reflects it; duplicates rejected', async () => {
  const u = await newUser();
  assert.match(u.setCookie, /HttpOnly/);
  assert.match(u.setCookie, /SameSite=Lax/);
  assert.equal((await call('GET', '/api/me', { cookie: u.cookie })).data.user.username, u.username);
  assert.equal((await call('GET', '/api/me')).data.user, null);
  const dup = await call('POST', '/api/register', { body: { username: u.username.toUpperCase(), password: 'password123', invite: INVITE } });
  assert.equal(dup.status, 409);
});

test('login: right password works, wrong password and unknown user get the same 401', async () => {
  const u = await newUser();
  assert.equal((await call('POST', '/api/login', { body: { username: u.username, password: 'password123' } })).status, 200);
  const wrong = await call('POST', '/api/login', { body: { username: u.username, password: 'wrongpass1' } });
  const ghost = await call('POST', '/api/login', { body: { username: 'ghost' + uname(), password: 'wrongpass1' } });
  assert.equal(wrong.status, 401);
  assert.equal(ghost.status, 401);
  assert.equal(wrong.data.error, ghost.data.error);
});

test('login is throttled after repeated failures', async () => {
  const u = await newUser();
  let last;
  for (let i = 0; i < 9; i++) last = await call('POST', '/api/login', { body: { username: u.username, password: 'badbadbad' + i } });
  assert.equal(last.status, 429);
  // even the correct password is blocked during the lockout window
  assert.equal((await call('POST', '/api/login', { body: { username: u.username, password: 'password123' } })).status, 429);
});

test('tampered or forged session cookie is rejected', async () => {
  const u = await newUser();
  const forged = u.cookie.slice(0, -3) + 'abc';
  assert.equal((await call('GET', '/api/me', { cookie: forged })).data.user, null);
  assert.equal((await call('POST', '/api/sync', { cookie: forged, body: { marks: {} } })).status, 401);
});

test('sync requires login and rejects cross-site / non-JSON / invalid payloads', async () => {
  assert.equal((await call('POST', '/api/sync', { body: { marks: {} } })).status, 401);
  const u = await newUser();
  const evil = await call('POST', '/api/sync', { cookie: u.cookie, body: { marks: {} }, headers: { origin: 'https://evil.example' } });
  assert.equal(evil.status, 403);
  const res = await fetch(BASE + '/api/sync', { method: 'POST', headers: { cookie: u.cookie, 'content-type': 'text/plain' }, body: '{}' });
  assert.equal(res.status, 415);
  assert.equal((await call('POST', '/api/sync', { cookie: u.cookie, body: { marks: { 好: { s: 'x', t: 1 } } } })).status, 400);
  assert.equal((await call('POST', '/api/sync', { cookie: u.cookie, body: { marks: { 好: { s: 'k', t: 'now' } } } })).status, 400);
  assert.equal((await call('POST', '/api/sync', { cookie: u.cookie, body: { marks: { 好: { s: 'k', t: Date.now() + 9e9 } } } })).status, 400);
});

test('sync merges last-write-wins per word and is shared across devices', async () => {
  const u = await newUser();
  // device A
  const a = await call('POST', '/api/sync', { cookie: u.cookie, body: { marks: { 好: { s: 'k', t: 1000 }, 你: { s: 'r', t: 1000 } } } });
  assert.deepEqual(a.data.marks['好'], { s: 'k', t: 1000 });
  // device B logs in separately, sends an older edit for 好 and a newer one for 你
  const loginB = await call('POST', '/api/login', { body: { username: u.username, password: 'password123' } });
  const b = await call('POST', '/api/sync', { cookie: loginB.cookie, body: { marks: { 好: { s: 'r', t: 500 }, 你: { s: '', t: 2000 }, 他: { s: 'k', t: 1500 } } } });
  assert.deepEqual(b.data.marks['好'], { s: 'k', t: 1000 }, 'older edit must not overwrite');
  assert.deepEqual(b.data.marks['你'], { s: '', t: 2000 }, 'newer clear wins');
  assert.deepEqual(b.data.marks['他'], { s: 'k', t: 1500 });
  // device A pulls everything with an empty payload
  const pull = await call('POST', '/api/sync', { cookie: u.cookie, body: { marks: {} } });
  assert.equal(Object.keys(pull.data.marks).length, 3);
});

test("one user's progress is not visible to another user", async () => {
  const u1 = await newUser();
  const u2 = await newUser();
  await call('POST', '/api/sync', { cookie: u1.cookie, body: { marks: { 秘密: { s: 'k', t: 1000 } } } });
  const r = await call('POST', '/api/sync', { cookie: u2.cookie, body: { marks: {} } });
  assert.deepEqual(r.data.marks, {});
});

test('logout clears the cookie', async () => {
  const u = await newUser();
  const r = await call('POST', '/api/logout', { cookie: u.cookie, body: {} });
  assert.equal(r.status, 200);
  assert.match(r.raw, /Max-Age=0/);
});

const card = (o = {}) => ({ due: 20000, ivl: 3, ease: 2500, reps: 2, lapses: 0, added: 19990, t: 1000, ...o });

test('sync stores srs cards last-write-wins and still accepts marks-only clients', async () => {
  const u = await newUser();
  const a = await call('POST', '/api/sync', { cookie: u.cookie, body: { marks: {}, srs: { 好: card(), 你: card() } } });
  assert.equal(a.status, 200);
  assert.deepEqual(a.data.srs['好'], card());
  const b = await call('POST', '/api/sync', {
    cookie: u.cookie,
    body: { marks: {}, srs: { 好: card({ ivl: 9, t: 500 }), 你: card({ ivl: 0, due: 20001, t: 2000 }) } },
  });
  assert.deepEqual(b.data.srs['好'], card(), 'older edit must not overwrite');
  assert.deepEqual(b.data.srs['你'], card({ ivl: 0, due: 20001, t: 2000 }), 'newer edit wins');
  const old = await call('POST', '/api/sync', { cookie: u.cookie, body: { marks: { 好: { s: 'k', t: 1000 } } } });
  assert.equal(old.status, 200, 'clients that only send marks keep working');
  assert.equal(Object.keys(old.data.srs).length, 2);
  assert.deepEqual(old.data.marks['好'], { s: 'k', t: 1000 });
});

test('sync rejects invalid srs cards', async () => {
  const u = await newUser();
  const bad = [
    { 好: card({ ease: 1200 }) },
    { 好: card({ ivl: 400 }) },
    { 好: card({ due: 1.5 }) },
    { 好: card({ reps: undefined }) },
    { 好: card({ t: 'now' }) },
    { 好: card({ t: Date.now() + 9e9 }) },
    { '': card() },
    'nope',
  ];
  for (const srs of bad) {
    const r = await call('POST', '/api/sync', { cookie: u.cookie, body: { marks: {}, srs } });
    assert.equal(r.status, 400, JSON.stringify(srs));
  }
  const pull = await call('POST', '/api/sync', { cookie: u.cookie, body: { marks: {} } });
  assert.deepEqual(pull.data.srs, {}, 'nothing from the rejected requests was stored');
});

const attempt = (o = {}) => ({ id: 'att1', test: 3, mode: 'study', at: 1000, upd: 1000, deleted: false, data: { answers: { 1: true }, selfMarks: {}, scores: {} }, ...o });
const sync2 = (u, attempts) => call('POST', '/api/exam-sync', { cookie: u.cookie, body: { attempts } });

test('exam-sync requires login and rejects invalid attempts', async () => {
  assert.equal((await call('POST', '/api/exam-sync', { body: { attempts: [] } })).status, 401);
  const u = await newUser();
  assert.equal((await sync2(u, 'x')).status, 400);
  for (const bad of [attempt({ id: 'a b' }), attempt({ mode: 'x' }), attempt({ test: 0 }), attempt({ upd: 'now' }), attempt({ upd: Date.now() + 9e9 }), attempt({ data: null })]) {
    assert.equal((await sync2(u, [bad])).status, 400);
  }
  assert.equal((await sync2(u, [attempt({ data: { answers: 'x'.repeat(30000) } })])).status, 413);
});

test('exam-sync merges last-write-wins, carries deletions and is private per user', async () => {
  const u = await newUser();
  const a = await sync2(u, [attempt(), attempt({ id: 'att2', test: 4 })]);
  assert.equal(a.status, 200);
  assert.equal(a.data.attempts.length, 2);
  const b = await sync2(u, [attempt({ upd: 500, data: { answers: { 1: false } } }), attempt({ id: 'att2', upd: 2000, deleted: true, data: {} })]);
  const byId = Object.fromEntries(b.data.attempts.map((x) => [x.id, x]));
  assert.deepEqual(byId.att1.data.answers, { 1: true }, 'older edit must not overwrite');
  assert.equal(byId.att2.deleted, true, 'newer deletion wins');
  const other = await newUser();
  assert.deepEqual((await sync2(other, [])).data.attempts, []);
});

// ---- Part 2: XP events and settings
const today = () => Math.floor(Date.now() / 864e5);
const ev = (id, over = {}) => ({ id, day: today(), kind: 'vocab', xp: 12, nCorrect: 5, nTotal: 6, at: Date.now(), ...over });

test('activity: needs a login', async () => {
  assert.equal((await call('POST', '/api/activity', { body: { events: [] } })).status, 401);
  assert.equal((await call('GET', '/api/settings')).status, 401);
});

test('activity: events add up across sends, a resent id counts once, and totals come back per day', async () => {
  const u = await newUser();
  const a = await call('POST', '/api/activity', { cookie: u.cookie, body: { events: [ev('e1'), ev('e2', { xp: 8 })] } });
  assert.equal(a.status, 200);
  assert.equal(a.data.total, 20);
  // a second device sends its own event plus a resend of e1
  const b = await call('POST', '/api/activity', { cookie: u.cookie, body: { events: [ev('e1'), ev('e3', { xp: 5, day: today() - 1 })] } });
  assert.equal(b.data.total, 25);
  assert.deepEqual(b.data.days, [[today() - 1, 5], [today(), 20]]);
  assert.equal(b.data.perfect, 0);
  const t = await call('GET', `/api/activity/today?day=${today()}`, { cookie: u.cookie });
  assert.deepEqual(t.data.events.map((e) => e.id).sort(), ['e1', 'e2']);
  assert.deepEqual(t.data.events.find((e) => e.id === 'e1'), { id: 'e1', kind: 'vocab', xp: 12, nCorrect: 5, nTotal: 6 });
});

test('activity: counts perfect runs and rejects bad events', async () => {
  const u = await newUser();
  const ok = await call('POST', '/api/activity', { cookie: u.cookie, body: { events: [ev('p1', { nCorrect: 6, nTotal: 6 }), ev('p2', { kind: 'card', nCorrect: 9, nTotal: 9 })] } });
  assert.equal(ok.data.perfect, 1, 'cards are not runs');
  for (const bad of [ev('x', { xp: 101 }), ev('x', { xp: -1 }), ev('x', { day: today() + 3 }), ev('x', { kind: 'cheat' }), ev('bad id!'), ev('x', { nCorrect: 7, nTotal: 6 })]) {
    assert.equal((await call('POST', '/api/activity', { cookie: u.cookie, body: { events: [bad] } })).status, 400, JSON.stringify(bad));
  }
  const many = Array.from({ length: 201 }, (_, i) => ev('m' + i));
  assert.equal((await call('POST', '/api/activity', { cookie: u.cookie, body: { events: many } })).status, 413);
});

test('settings: last write wins by updatedAt', async () => {
  const u = await newUser();
  assert.deepEqual((await call('GET', '/api/settings', { cookie: u.cookie })).data, { data: null, updatedAt: 0 });
  const put = (data, updatedAt) => call('PUT', '/api/settings', { cookie: u.cookie, body: { data, updatedAt } });
  assert.deepEqual((await put({ goal: 100 }, 2000)).data, { data: { goal: 100 }, updatedAt: 2000 });
  assert.deepEqual((await put({ goal: 20 }, 1000)).data, { data: { goal: 100 }, updatedAt: 2000 }, 'older write loses');
  assert.deepEqual((await call('GET', '/api/settings', { cookie: u.cookie })).data, { data: { goal: 100 }, updatedAt: 2000 });
  assert.equal((await put('nope', 3000)).status, 400);
  const cross = await call('PUT', '/api/settings', { cookie: u.cookie, body: { data: {}, updatedAt: 4000 }, headers: { origin: 'https://evil.example' } });
  assert.equal(cross.status, 403, 'PUT is CSRF-guarded like POST');
});

test('activity: events spread over many days in one batch are accepted, and the answer lists the ids kept', async () => {
  const u = await newUser();
  const events = Array.from({ length: 150 }, (_, i) => ev('d' + i, { day: today() - i, xp: 1 }));
  const r = await call('POST', '/api/activity', { cookie: u.cookie, body: { events } });
  assert.equal(r.status, 200);
  assert.equal(r.data.total, 150);
  assert.equal(r.data.accepted.length, 150);
  const again = await call('POST', '/api/activity', { cookie: u.cookie, body: { events: events.slice(0, 3) } });
  assert.deepEqual(again.data.accepted.sort(), ['d0', 'd1', 'd2'], 'a resent id is kept, not counted twice');
  assert.equal(again.data.total, 150);
});

const sub = (over = {}) => ({
  endpoint: 'https://push.example.com/send/' + Math.random().toString(36).slice(2),
  p256dh: 'B' + 'x'.repeat(86),
  auth: 'a'.repeat(22),
  tz: 'Asia/Ho_Chi_Minh',
  hour: 20,
  ...over,
});

test('push: the public key is served, subscribing needs a login and valid data', async () => {
  const k = await call('GET', '/api/push/key');
  assert.equal(k.status, 200);
  assert.match(k.data.key, /^[A-Za-z0-9_-]{80,100}$/);
  assert.equal((await call('POST', '/api/push/subscribe', { body: sub() })).status, 401);
  const u = await newUser();
  assert.equal((await call('POST', '/api/push/subscribe', { cookie: u.cookie, body: sub() })).status, 200);
  for (const bad of [sub({ endpoint: 'http://push.example.com/x' }), sub({ endpoint: 'nope' }), sub({ p256dh: '' }), sub({ auth: 5 }), sub({ tz: 'Mars/Base' }), sub({ tz: '' }), sub({ hour: 24 }), sub({ hour: -1 }), sub({ hour: 1.5 })]) {
    assert.equal((await call('POST', '/api/push/subscribe', { cookie: u.cookie, body: bad })).status, 400, JSON.stringify(bad));
  }
});

test('push: subscribing again with the same endpoint updates the hour; at most 10 devices; unsubscribe removes', async () => {
  const u = await newUser();
  const s = sub();
  assert.equal((await call('POST', '/api/push/subscribe', { cookie: u.cookie, body: s })).status, 200);
  assert.equal((await call('POST', '/api/push/subscribe', { cookie: u.cookie, body: { ...s, hour: 7 } })).status, 200);
  for (let i = 0; i < 9; i++) assert.equal((await call('POST', '/api/push/subscribe', { cookie: u.cookie, body: sub() })).status, 200);
  assert.equal((await call('POST', '/api/push/subscribe', { cookie: u.cookie, body: sub() })).status, 429, 'the 11th device');
  assert.equal((await call('POST', '/api/push/subscribe', { cookie: u.cookie, body: { ...s, hour: 8 } })).status, 200, 'an existing device can still change its hour');
  assert.equal((await call('POST', '/api/push/unsubscribe', { cookie: u.cookie, body: { endpoint: s.endpoint } })).status, 200);
  assert.equal((await call('POST', '/api/push/unsubscribe', { body: { endpoint: s.endpoint } })).status, 401);
  assert.equal((await call('POST', '/api/push/unsubscribe', { cookie: u.cookie, body: {} })).status, 400);
});

test('push: a device belongs to one account, and malformed keys or endpoints are refused', async () => {
  const a = await newUser();
  const b = await newUser();
  const shared = sub();
  const mine = [shared, ...Array.from({ length: 9 }, () => sub())];
  for (const s of mine) assert.equal((await call('POST', '/api/push/subscribe', { cookie: a.cookie, body: s })).status, 200);
  assert.equal((await call('POST', '/api/push/subscribe', { cookie: a.cookie, body: sub() })).status, 429, 'A is full');
  assert.equal((await call('POST', '/api/push/subscribe', { cookie: b.cookie, body: shared })).status, 200, 'B takes over the browser');
  assert.equal((await call('POST', '/api/push/subscribe', { cookie: a.cookie, body: sub() })).status, 200, 'A lost that device, so has room again');
  for (const bad of [sub({ endpoint: ['https://x.example/p'] }), sub({ p256dh: 'x'.repeat(60) }), sub({ auth: 'a'.repeat(30) })]) {
    assert.equal((await call('POST', '/api/push/subscribe', { cookie: b.cookie, body: bad })).status, 400, JSON.stringify(bad).slice(0, 60));
  }
});

test('prefs: need a session; save, read back, overwrite and remove; per account', async () => {
  assert.equal((await call('GET', '/api/prefs')).status, 401);
  assert.equal((await call('PUT', '/api/prefs', { body: { prefs: { hsk4_filter: 'r' } } })).status, 401);
  const u = await newUser();
  assert.deepEqual((await call('GET', '/api/prefs', { cookie: u.cookie })).data, { prefs: {} });
  const put = (prefs) => call('PUT', '/api/prefs', { cookie: u.cookie, body: { prefs } });
  assert.equal((await put({ hsk4_filter: 'r', hsk4_write_3: '我今天…', 'hsk4-remind-hour': '21' })).status, 200);
  assert.deepEqual((await call('GET', '/api/prefs', { cookie: u.cookie })).data.prefs, { hsk4_filter: 'r', hsk4_write_3: '我今天…', 'hsk4-remind-hour': '21' });
  assert.equal((await put({ hsk4_filter: 'k', hsk4_write_3: null })).status, 200);
  assert.deepEqual((await call('GET', '/api/prefs', { cookie: u.cookie })).data.prefs, { hsk4_filter: 'k', 'hsk4-remind-hour': '21' });
  const other = await newUser();
  assert.deepEqual((await call('GET', '/api/prefs', { cookie: other.cookie })).data, { prefs: {} });
});

test('prefs: rejects foreign keys, non-string values, huge values and too many keys', async () => {
  const u = await newUser();
  const put = (prefs) => call('PUT', '/api/prefs', { cookie: u.cookie, body: { prefs } });
  assert.equal((await put({ session: 'x' })).status, 400);
  assert.equal((await put({ hsk4_filter: 5 })).status, 400);
  assert.equal((await put({ hsk4_write_1: 'x'.repeat(20001) })).status, 400);
  assert.equal((await call('PUT', '/api/prefs', { cookie: u.cookie, body: { prefs: [] } })).status, 400);
  const many = Object.fromEntries(Array.from({ length: 61 }, (_, i) => ['hsk4_k' + i, 'v']));
  assert.equal((await put(many)).status, 413);
  for (let b = 0; b < 5; b++) assert.equal((await put(Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`hsk4_b${b}_${i}`, 'v'])))).status, 200);
  assert.equal((await put({ hsk4_one_more: 'v' })).status, 413); // 300 keys is the cap
});
