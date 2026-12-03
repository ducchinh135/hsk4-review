import { Hono } from 'hono';
import { readJson, requireUser } from '../middleware.js';

export const KINDS = ['vocab', 'grammar', 'compare', 'listening', 'reading', 'exam', 'exam-real', 'game', 'card', 'bonus'];
const MAX_PER_REQUEST = 200;
const MAX_PER_DAY = 500;
const HISTORY_DAYS = 400;
const MAX_SETTINGS = 4000; // bytes of JSON
const INVALID = { error: 'Dữ liệu không hợp lệ.' };
const isInt = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
// The learner's local day may run ahead of UTC, never by more than a day.
const maxDay = () => Math.floor(Date.now() / 864e5) + 1;

const valid = (e, top) =>
  e &&
  typeof e === 'object' &&
  typeof e.id === 'string' &&
  /^[a-z0-9-]{1,40}$/i.test(e.id) &&
  isInt(e.day, 0, top) &&
  KINDS.includes(e.kind) &&
  isInt(e.xp, 0, 100) &&
  isInt(e.nTotal, 0, 1000) &&
  isInt(e.nCorrect, 0, e.nTotal);

// Kinds that are runs of answered questions (for the "perfect run" count).
const PERFECT = `n_total >= 5 AND n_correct = n_total AND kind NOT IN ('card', 'game', 'bonus', 'exam-real')`;

const activity = new Hono();

// Store the client's events (a resent id is ignored) and answer with the account's XP per day for the
// last 400 days, the all-time total and the number of perfect runs.
activity.post('/activity', requireUser, async (c) => {
  const db = c.env.DB;
  const uid = c.get('uid');
  const body = await readJson(c);
  if (!body || !Array.isArray(body.events)) return c.json(INVALID, 400);
  if (body.events.length > MAX_PER_REQUEST) return c.json({ error: 'Quá nhiều sự kiện.' }, 413);
  const top = maxDay();
  if (!body.events.every((e) => valid(e, top))) return c.json(INVALID, 400);

  // ids kept: newly stored or already stored; an id dropped by the per-day cap stays in the client's queue
  const accepted = [];
  if (body.events.length) {
    const ids = body.events.map((e) => e.id);
    const stored = new Set();
    for (let i = 0; i < ids.length; i += 90) {
      const chunk = ids.slice(i, i + 90);
      const { results } = await db.prepare(`SELECT id FROM activity WHERE user_id = ? AND id IN (${chunk.map(() => '?').join(',')})`).bind(uid, ...chunk).all();
      for (const r of results) stored.add(r.id);
    }
    // at most MAX_PER_DAY events per day; a range query keeps the bound parameters few
    const dayList = body.events.map((e) => e.day);
    const { results: counts } = await db
      .prepare('SELECT day, COUNT(*) AS n FROM activity WHERE user_id = ? AND day BETWEEN ? AND ? GROUP BY day')
      .bind(uid, Math.min(...dayList), Math.max(...dayList))
      .all();
    const room = {};
    for (const r of counts) room[r.day] = MAX_PER_DAY - r.n;
    const now = Date.now();
    const stmts = [];
    const seen = new Set();
    for (const e of body.events) {
      if (stored.has(e.id) || seen.has(e.id)) {
        accepted.push(e.id);
        continue;
      }
      if ((room[e.day] ?? MAX_PER_DAY) <= 0) continue;
      room[e.day] = (room[e.day] ?? MAX_PER_DAY) - 1;
      seen.add(e.id);
      accepted.push(e.id);
      stmts.push(
        db
          .prepare('INSERT OR IGNORE INTO activity (user_id, id, day, kind, xp, n_correct, n_total, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(uid, e.id, e.day, e.kind, e.xp, e.nCorrect, e.nTotal, now)
      );
    }
    for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
  }

  const [days, totals] = await db.batch([
    db.prepare('SELECT day, SUM(xp) AS xp FROM activity WHERE user_id = ? AND day > ? GROUP BY day ORDER BY day').bind(uid, top - HISTORY_DAYS),
    db.prepare(`SELECT COALESCE(SUM(xp), 0) AS total, COALESCE(SUM(CASE WHEN ${PERFECT} THEN 1 ELSE 0 END), 0) AS perfect FROM activity WHERE user_id = ?`).bind(uid),
  ]);
  const t = totals.results[0];
  return c.json({ days: days.results.map((r) => [r.day, r.xp]), total: t.total, perfect: t.perfect, accepted });
});

// The events of one day, so a new device can work out that day's quests.
activity.get('/activity/today', requireUser, async (c) => {
  const day = Number(c.req.query('day'));
  if (!isInt(day, 0, maxDay())) return c.json(INVALID, 400);
  const { results } = await c.env.DB.prepare('SELECT id, kind, xp, n_correct, n_total FROM activity WHERE user_id = ? AND day = ?').bind(c.get('uid'), day).all();
  return c.json({ events: results.map((r) => ({ id: r.id, kind: r.kind, xp: r.xp, nCorrect: r.n_correct, nTotal: r.n_total })) });
});

const readSettings = async (db, uid) => {
  const row = await db.prepare('SELECT data, updated_at FROM user_settings WHERE user_id = ?').bind(uid).first();
  return row ? { data: JSON.parse(row.data), updatedAt: row.updated_at } : { data: null, updatedAt: 0 };
};

activity.get('/settings', requireUser, async (c) => c.json(await readSettings(c.env.DB, c.get('uid'))));

// Last write wins by the client's edit time; answers with the settings that won.
activity.put('/settings', requireUser, async (c) => {
  const db = c.env.DB;
  const uid = c.get('uid');
  const body = await readJson(c);
  if (!body || !body.data || typeof body.data !== 'object' || Array.isArray(body.data) || !isInt(body.updatedAt, 1, Date.now() + 864e5)) return c.json(INVALID, 400);
  const data = JSON.stringify(body.data);
  if (data.length > MAX_SETTINGS) return c.json({ error: 'Cài đặt quá lớn.' }, 413);
  await db
    .prepare(
      `INSERT INTO user_settings (user_id, data, updated_at) VALUES (?1, ?2, ?3)
       ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at WHERE excluded.updated_at > user_settings.updated_at`
    )
    .bind(uid, data, body.updatedAt)
    .run();
  return c.json(await readSettings(db, uid));
});

export default activity;
