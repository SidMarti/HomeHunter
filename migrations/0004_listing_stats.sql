-- Run once in the D1 console. Real, first-party counts for each listing page.
CREATE TABLE IF NOT EXISTS listing_stats (
  listing_id TEXT PRIMARY KEY,
  first_seen TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 0,
  saves INTEGER NOT NULL DEFAULT 0
);
