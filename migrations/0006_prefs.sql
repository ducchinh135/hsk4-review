-- Small per-user preferences and drafts that used to live only in the browser's localStorage (list filters,
-- sound and pinyin switches, listening speed, writing drafts, ...): one row per (user, key), the value is the
-- string the client stored. The last PUT wins.
CREATE TABLE user_prefs (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key        TEXT NOT NULL,
  value      TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, key)
);
