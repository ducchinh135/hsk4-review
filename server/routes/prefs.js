import { Hono } from 'hono';
import { readJson, requireUser } from '../middleware.js';

const MAX_PER_REQUEST = 60;
const MAX_KEYS = 300; // per account
const MAX_VALUE = 20000; // characters: a writing draft is the biggest
const KEY = /^hsk4[_-][A-Za-z0-9_.:-]{0,64}$/;
const INVALID = { error: 'Dữ liệu không hợp lệ.' };

const prefs = new Hono();

// Every preference of the account: { prefs: { key: value } }.
prefs.get('/prefs', requireUser, async (c) => {
  const { results } = await c.env.DB.prepare('SELECT key, value FROM user_prefs WHERE user_id = ?').bind(c.get('uid')).all();
  return c.json({ prefs: Object.fromEntries(results.map((r) => [r.key, r.value])) });
});

// Save changed preferences: { prefs: { key: string | null } }, null removes the key.
prefs.put('/prefs', requireUser, async (c) => {
  const db = c.env.DB;
  const uid = c.get('uid');
  const body = await readJson(c);
  if (!body || !body.prefs || typeof body.prefs !== 'object' || Array.isArray(body.prefs)) return c.json(INVALID, 400);
  const entries = Object.entries(body.prefs);
  if (entries.length > MAX_PER_REQUEST) return c.json({ error: 'Quá nhiều mục.' }, 413);
  for (const [k, v] of entries) {
    if (!KEY.test(k) || !(v === null || (typeof v === 'string' && v.length <= MAX_VALUE))) return c.json(INVALID, 400);
  }

  const { results } = await db.prepare('SELECT key FROM user_prefs WHERE user_id = ?').bind(uid).all();
  const have = new Set(results.map((r) => r.key));
  for (const [k, v] of entries) {
    if (v === null) have.delete(k);
    else have.add(k);
  }
  if (have.size > MAX_KEYS) return c.json({ error: 'Quá nhiều mục.' }, 413);

  const now = Date.now();
  const stmts = entries.map(([k, v]) =>
    v === null
      ? db.prepare('DELETE FROM user_prefs WHERE user_id = ?1 AND key = ?2').bind(uid, k)
      : db
          .prepare(
            `INSERT INTO user_prefs (user_id, key, value, updated_at) VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
          )
          .bind(uid, k, v, now)
  );
  for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
  return c.json({ ok: true });
});

export default prefs;
