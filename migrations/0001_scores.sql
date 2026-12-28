-- MICRO ARCADE — D1 leaderboard schema.
-- Apply locally:  npm run db:migrate:local
-- Apply remotely: npm run db:migrate:remote

CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL UNIQUE,
  game TEXT NOT NULL,
  player TEXT NOT NULL,
  score INTEGER NOT NULL,
  meta TEXT,
  day TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scores_game_day ON scores (game, day, score DESC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_scores_game_score ON scores (game, score DESC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_scores_player_day ON scores (game, day, player);
