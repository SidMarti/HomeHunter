-- Records when an agent accepted the agent terms (/agent-terms/).
ALTER TABLE agent_accounts ADD COLUMN terms_accepted_at TEXT;
