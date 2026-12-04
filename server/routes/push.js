import { Hono } from 'hono';
import { readJson, requireUser } from '../middleware.js';

const MAX_DEVICES = 10;
const INVALID = { error: 'Dữ liệu không hợp lệ.' };
// p256dh is 65 bytes and auth 16 bytes, unpadded base64url.
const b64u = (s, len) => typeof s === 'string' && s.length === len && /^[A-Za-z0-9_-]+$/.test(s);

function validTz(tz) {
  if (typeof tz !== 'string' || !tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const push = new Hono();

// The public VAPID key the browser subscribes with; 503 when reminders are not set up on this server.
push.get('/push/key', (c) => {
  const key = c.env.VAPID_PUBLIC_KEY;
  return key ? c.json({ key }) : c.json({ error: 'Chưa bật nhắc học.' }, 503);
});

// Save (or update the hour and zone of) a device's subscription.
push.post('/push/subscribe', requireUser, async (c) => {
  const db = c.env.DB;
  const uid = c.get('uid');
  const b = await readJson(c);
  let host = '';
  try {
    if (typeof b?.endpoint !== 'string') throw new Error('endpoint');
    const u = new URL(b.endpoint);
    host = u.protocol === 'https:' ? u.host : '';
  } catch {
    host = '';
  }
  if (!b || !host || b.endpoint.length > 600 || !b64u(b.p256dh, 87) || !b64u(b.auth, 22) || !validTz(b.tz) || !Number.isInteger(b.hour) || b.hour < 0 || b.hour > 23) {
    return c.json(INVALID, 400);
  }
  // A browser belongs to one account: signing in as someone else takes the subscription over.
  await db.prepare('DELETE FROM push_subs WHERE endpoint = ? AND user_id != ?').bind(b.endpoint, uid).run();
  const have = await db.prepare('SELECT 1 AS x FROM push_subs WHERE user_id = ? AND endpoint = ?').bind(uid, b.endpoint).first();
  if (!have) {
    const { n } = await db.prepare('SELECT COUNT(*) AS n FROM push_subs WHERE user_id = ?').bind(uid).first();
    if (n >= MAX_DEVICES) return c.json({ error: 'Quá nhiều thiết bị.' }, 429);
  }
  await db
    .prepare(
      `INSERT INTO push_subs (user_id, endpoint, p256dh, auth, tz, hour, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (user_id, endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, tz = excluded.tz, hour = excluded.hour`
    )
    .bind(uid, b.endpoint, b.p256dh, b.auth, b.tz, b.hour, Date.now())
    .run();
  return c.json({ ok: true });
});

push.post('/push/unsubscribe', requireUser, async (c) => {
  const b = await readJson(c);
  if (!b || typeof b.endpoint !== 'string' || !b.endpoint) return c.json(INVALID, 400);
  await c.env.DB.prepare('DELETE FROM push_subs WHERE user_id = ? AND endpoint = ?').bind(c.get('uid'), b.endpoint).run();
  return c.json({ ok: true });
});

export default push;
