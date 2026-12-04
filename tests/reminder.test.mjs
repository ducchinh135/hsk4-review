// Unit tests for the reminder worker's pure parts. Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDue, localParts, reminderText } from '../workers/reminder/schedule.js';
import { encryptPayload, generateVapidKeys, vapidHeaders } from '../workers/reminder/webpush.js';

const at = (iso) => Date.parse(iso);

test('localParts() gives the local hour and study day of a time zone', () => {
  // 2026-12-04 13:30 UTC is 20:30 in Ho Chi Minh (UTC+7)
  const p = localParts('Asia/Ho_Chi_Minh', at('2026-12-04T13:30:00Z'));
  assert.equal(p.hour, 20);
  assert.equal(p.day, Math.round(Date.UTC(2026, 11, 4) / 864e5));
  // 02:00 local still belongs to the evening before (the day starts at 04:00)
  const late = localParts('Asia/Ho_Chi_Minh', at('2026-12-04T19:00:00Z'));
  assert.equal(late.hour, 2);
  assert.equal(late.day, Math.round(Date.UTC(2026, 11, 4) / 864e5));
});

test('localParts() handles half-hour zones and daylight saving', () => {
  assert.equal(localParts('Asia/Kolkata', at('2026-12-04T14:30:00Z')).hour, 20);
  assert.equal(localParts('America/New_York', at('2026-07-04T00:30:00Z')).hour, 20);
  assert.equal(localParts('America/New_York', at('2026-12-04T00:30:00Z')).hour, 19);
});

test('localParts() returns null for an unknown time zone', () => {
  assert.equal(localParts('Mars/Base', Date.now()), null);
  assert.equal(localParts('', Date.now()), null);
});

test('isDue() is true only in the chosen hour and not twice a day', () => {
  const now = at('2026-12-04T13:30:00Z'); // 20:30 in Ho Chi Minh
  const day = Math.round(Date.UTC(2026, 11, 4) / 864e5);
  const sub = { tz: 'Asia/Ho_Chi_Minh', hour: 20, last_sent: null };
  assert.equal(isDue(sub, now), true);
  assert.equal(isDue({ ...sub, hour: 21 }, now), false);
  assert.equal(isDue({ ...sub, last_sent: day }, now), false);
  assert.equal(isDue({ ...sub, last_sent: day - 1 }, now), true);
  assert.equal(isDue({ ...sub, tz: 'Nope/Nope' }, now), false);
});

test('reminderText() mentions the streak and the XP left, or the thirsty tree', () => {
  const a = reminderText({ streak: 6, left: 18 });
  assert.match(a.body, /6 ngày/);
  assert.match(a.body, /18 XP/);
  const b = reminderText({ streak: 0, left: 50 });
  assert.match(b.body, /Cây/);
  assert.equal(a.url, '/dashboard');
  assert.ok(a.title);
});

test('vapidHeaders() builds a signed ES256 JWT for the endpoint origin', async () => {
  const keys = await generateVapidKeys();
  const h = await vapidHeaders('https://push.example.com/send/abc', keys, 'mailto:admin@example.com', 1_800_000_000);
  const [hd, pl, sig] = h.jwt.split('.');
  assert.deepEqual(JSON.parse(Buffer.from(hd, 'base64url')), { typ: 'JWT', alg: 'ES256' });
  const claims = JSON.parse(Buffer.from(pl, 'base64url'));
  assert.equal(claims.aud, 'https://push.example.com');
  assert.equal(claims.sub, 'mailto:admin@example.com');
  assert.ok(claims.exp > 1_800_000_000 && claims.exp <= 1_800_000_000 + 86400);
  assert.equal(Buffer.from(sig, 'base64url').length, 64);
  const pub = await crypto.subtle.importKey('raw', Buffer.from(keys.publicKey, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.equal(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, Buffer.from(sig, 'base64url'), new TextEncoder().encode(hd + '.' + pl)), true);
  assert.equal(h.authorization, `vapid t=${h.jwt}, k=${keys.publicKey}`);
});

test('encryptPayload() makes an aes128gcm body the browser can decrypt (RFC 8291)', async () => {
  const ua = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const uaPub = Buffer.from(await crypto.subtle.exportKey('raw', ua.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  const text = JSON.stringify({ title: 'Chào', body: '🔥 Chuỗi 6 ngày' });
  const body = await encryptPayload(text, uaPub.toString('base64url'), Buffer.from(auth).toString('base64url'));

  // header: salt(16) | rs(4) | idlen(1) | keyid(65)
  const salt = body.slice(0, 16);
  assert.equal(new DataView(body.buffer, body.byteOffset).getUint32(16), 4096);
  assert.equal(body[20], 65);
  const asPub = body.slice(21, 86);
  const cipher = body.slice(86);

  const asKey = await crypto.subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, ua.privateKey, 256));
  const hkdf = async (ikm, s, info, len) => {
    const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: s, info }, k, len * 8));
  };
  const enc = new TextEncoder();
  const cat = (...a) => Uint8Array.from(a.flatMap((x) => [...x]));
  const ikm = await hkdf(secret, auth, cat(enc.encode('WebPush: info\0'), uaPub, asPub), 32);
  const cek = await hkdf(ikm, salt, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(ikm, salt, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, key, cipher));
  assert.equal(plain[plain.length - 1], 2, 'last record delimiter');
  assert.equal(new TextDecoder().decode(plain.slice(0, -1)), text);
});

import { runReminders } from '../workers/reminder/index.js';

// A tiny stand-in for D1: answers by what the SQL mentions and records writes.
function fakeDb({ subs, xp = [], settings = null }) {
  const log = [];
  const stmt = (sql) => ({
    bind: (...args) => ({
      all: async () => ({ results: sql.includes('FROM push_subs') ? subs : sql.includes('FROM activity') ? xp : [] }),
      first: async () => (sql.includes('user_settings') ? (settings ? { data: JSON.stringify(settings) } : null) : null),
      run: async () => (log.push({ sql, args }), {}),
    }),
    all: async () => ({ results: subs }),
  });
  return { prepare: stmt, log };
}
const NOW = Date.parse('2026-12-04T13:30:00Z'); // 20:30 in Ho Chi Minh
const DAY = Math.round(Date.UTC(2026, 11, 4) / 864e5);
const mk = (n, over = {}) => ({ user_id: 1, endpoint: 'https://p.example/' + n, p256dh: 'k', auth: 'a', tz: 'Asia/Ho_Chi_Minh', hour: 20, last_sent: null, ...over });

test('runReminders() sends to due devices, marks the day, removes gone endpoints, and survives a failing one', async () => {
  const subs = [mk(1), mk(2), mk(3), mk(4, { hour: 9 }), mk(5, { tz: 'Nope/Nope' })];
  const db = fakeDb({ subs, xp: [{ day: DAY - 1, xp: 40 }, { day: DAY, xp: 10 }], settings: { goal: 50 } });
  const sent = [];
  const send = async (sub, payload) => {
    sent.push([sub.endpoint, payload]);
    if (sub.endpoint.endsWith('/1')) throw new Error('network');
    return sub.endpoint.endsWith('/2') ? 410 : 201;
  };
  const r = await runReminders({ DB: db, VAPID_PUBLIC_KEY: 'p', VAPID_PRIVATE_KEY: 'd', VAPID_SUBJECT: 'mailto:a@b.c' }, NOW, send);
  assert.deepEqual(sent.map((s) => s[0]), ['https://p.example/1', 'https://p.example/2', 'https://p.example/3']);
  assert.match(sent[2][1].body, /40 XP/, 'goal 50 minus 10 done');
  assert.deepEqual([r.sent, r.removed, r.failed], [1, 1, 1]);
  assert.ok(db.log.some((l) => l.sql.includes('DELETE FROM push_subs') && l.args.includes('https://p.example/2')));
  assert.ok(db.log.some((l) => l.sql.includes('UPDATE push_subs SET last_sent') && l.args.includes(DAY) && l.args.includes('https://p.example/3')));
  assert.ok(!db.log.some((l) => l.args.includes('https://p.example/1')), 'a failed send is retried next hour, not marked');
});

test('runReminders() does not send once today\'s goal is reached', async () => {
  const db = fakeDb({ subs: [mk(1)], xp: [{ day: DAY, xp: 60 }], settings: null });
  const sent = [];
  const r = await runReminders({ DB: db, VAPID_PUBLIC_KEY: 'p', VAPID_PRIVATE_KEY: 'd', VAPID_SUBJECT: 's' }, NOW, async (s) => sent.push(s));
  assert.equal(sent.length, 0);
  assert.equal(r.sent, 0);
});
