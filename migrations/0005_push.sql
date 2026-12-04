-- Web Push subscriptions for the study reminder. The reminder Worker reads this table every hour.
CREATE TABLE push_subs (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint   TEXT NOT NULL,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  tz         TEXT NOT NULL,       -- IANA name of the device's time zone, e.g. Asia/Ho_Chi_Minh
  hour       INTEGER NOT NULL,    -- reminder hour in the device's local time, 0-23
  last_sent  INTEGER,             -- study day (in tz) of the last reminder, so there is at most one a day
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, endpoint)
);
