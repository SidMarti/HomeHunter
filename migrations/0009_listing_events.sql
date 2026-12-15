-- Run once in the D1 console. Timestamped views and saves so the home page can show what was
-- viewed and saved the most in the past 24 hours. Real first-party counts only.
CREATE TABLE IF NOT EXISTS listing_events (
  listing_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_listing_events_at ON listing_events (at);
