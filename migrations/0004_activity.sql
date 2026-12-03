-- One row per XP event. The id is made by the client (random, unique), so a resend counts once and two
-- devices studying the same day add up instead of overwriting each other.
CREATE TABLE activity (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id         TEXT NOT NULL,
  day        INTEGER NOT NULL,   -- days since the epoch in the learner's local time, the day starting at 04:00
  kind       TEXT NOT NULL,      -- 'vocab' | 'grammar' | 'compare' | 'listening' | 'reading' | 'exam' | 'exam-real' | 'game' | 'card' | 'bonus'
  xp         INTEGER NOT NULL,
  n_correct  INTEGER NOT NULL DEFAULT 0,
  n_total    INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, id)
);
CREATE INDEX activity_user_day ON activity(user_id, day);

-- Per-user settings (daily goal, exam date, sound, ...) as JSON; last write wins by the client's updated_at.
CREATE TABLE user_settings (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data       TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
