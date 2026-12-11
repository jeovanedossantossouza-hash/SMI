CREATE TABLE IF NOT EXISTS exam_monitor_links (token TEXT PRIMARY KEY, exam_id TEXT NOT NULL, monitor_id TEXT NOT NULL, monitor_name TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(exam_id,monitor_id));
CREATE TABLE IF NOT EXISTS exam_monitor_attribution (attempt_id TEXT PRIMARY KEY, token TEXT NOT NULL, monitor_id TEXT NOT NULL, monitor_name TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_exam_monitor_attribution ON exam_monitor_attribution(monitor_id,attempt_id);
