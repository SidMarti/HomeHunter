-- Run once in the D1 console. Agent accounts and lead assignment.
CREATE TABLE IF NOT EXISTS agent_accounts (
  user_id INTEGER PRIMARY KEY REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'pending',   -- pending | approved | rejected | suspended
  brokerage TEXT NOT NULL,
  license TEXT NOT NULL,
  phone TEXT,
  agent_slug TEXT,                          -- links the account to a profile in src/data/agents.json
  created_at TEXT NOT NULL,
  reviewed_at TEXT
);
ALTER TABLE leads ADD COLUMN agent_user_id INTEGER;
ALTER TABLE leads ADD COLUMN requested_agent TEXT;
ALTER TABLE leads ADD COLUMN assigned_at TEXT;
ALTER TABLE leads ADD COLUMN lead_status TEXT NOT NULL DEFAULT 'new';
ALTER TABLE leads ADD COLUMN agent_note TEXT;
CREATE INDEX IF NOT EXISTS idx_leads_agent ON leads(agent_user_id, created_at);
-- To make yourself the admin (after you create your own account on the site):
--   UPDATE users SET role = 'admin' WHERE email = 'you@example.com';
