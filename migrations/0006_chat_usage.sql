-- Run once in the D1 console. Only counts messages per day (to control cost). Chat text is never stored.
CREATE TABLE IF NOT EXISTS chat_usage (
  day TEXT NOT NULL,
  who TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, who)
);
