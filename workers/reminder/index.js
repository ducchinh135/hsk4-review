// Study reminder Worker: runs every hour (cron) and sends one Web Push to each device whose local hour
// is its reminder hour, when the learner has not reached today's XP goal yet.
import { streakOf, DEFAULT_GOAL } from '../../src/progress.js';
import { isDue, localParts, reminderText } from './schedule.js';
import { sendPush } from './webpush.js';

const HISTORY_DAYS = 400;

async function progressOf(db, uid, today) {
  const { results } = await db
    .prepare('SELECT day, SUM(xp) AS xp FROM activity WHERE user_id = ? AND day BETWEEN ? AND ? GROUP BY day')
    .bind(uid, today - HISTORY_DAYS, today)
    .all();
  const dayXp = Object.fromEntries(results.map((r) => [r.day, r.xp]));
  const row = await db.prepare('SELECT data FROM user_settings WHERE user_id = ?').bind(uid).first();
  let goal = DEFAULT_GOAL;
  try {
    const g = JSON.parse(row?.data || '{}').goal;
    if (Number.isInteger(g) && g > 0) goal = g;
  } catch {
    // a broken settings blob means the default goal
  }
  return { dayXp, goal };
}

export async function runReminders(env, nowMs, send = sendPush) {
  const { results: subs } = await env.DB.prepare('SELECT user_id, endpoint, p256dh, auth, tz, hour, last_sent FROM push_subs').all();
  const keys = { publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY };
  const stats = { sent: 0, removed: 0, failed: 0, skipped: 0 };
  for (const sub of subs) {
    if (!isDue(sub, nowMs)) continue;
    try {
      const { day } = localParts(sub.tz, nowMs);
      const { dayXp, goal } = await progressOf(env.DB, sub.user_id, day);
      const done = dayXp[day] || 0;
      if (done >= goal) {
        stats.skipped++;
        continue;
      }
      const { streak } = streakOf(dayXp, day);
      const status = await send(sub, reminderText({ streak, left: goal - done }), keys, env.VAPID_SUBJECT);
      if (status === 404 || status === 410) {
        await env.DB.prepare('DELETE FROM push_subs WHERE user_id = ? AND endpoint = ?').bind(sub.user_id, sub.endpoint).run();
        stats.removed++;
      } else if (status >= 200 && status < 300) {
        await env.DB.prepare('UPDATE push_subs SET last_sent = ? WHERE user_id = ? AND endpoint = ?').bind(day, sub.user_id, sub.endpoint).run();
        stats.sent++;
      } else stats.failed++;
    } catch (err) {
      console.error('reminder failed', err);
      stats.failed++;
    }
  }
  return stats;
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(runReminders(env, Date.now()));
  },
};
