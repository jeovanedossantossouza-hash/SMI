CREATE TABLE IF NOT EXISTS member_permissions (discord_id TEXT PRIMARY KEY, display_name TEXT NOT NULL, mode TEXT NOT NULL, modules_json TEXT NOT NULL, updated_at TEXT NOT NULL, updated_by TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS member_permissions_audit (id TEXT PRIMARY KEY, discord_id TEXT NOT NULL, actor_id TEXT NOT NULL, before_json TEXT, after_json TEXT NOT NULL, created_at TEXT NOT NULL);
