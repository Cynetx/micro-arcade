-- Runtime settings written by the Telegram /admin panel (forced channel join, etc.).
-- The Worker also creates this table lazily via ensureSchema().
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
