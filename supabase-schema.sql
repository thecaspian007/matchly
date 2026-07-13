-- =============================================================
-- FIFA World Cup 2026 Prediction Game — Supabase Schema
-- Run this entire script in Supabase SQL Editor
-- =============================================================

-- 1. Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 1 AND age <= 120),
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Predictions table
CREATE TABLE IF NOT EXISTS predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id TEXT NOT NULL,
  predicted_home_score INTEGER NOT NULL CHECK (predicted_home_score >= 0),
  predicted_away_score INTEGER NOT NULL CHECK (predicted_away_score >= 0),
  home_team_name TEXT,
  away_team_name TEXT,
  predicted_winner TEXT,
  match_date TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, match_id)  -- One prediction per user per match
);

-- 3. Scores table (evaluated predictions)
CREATE TABLE IF NOT EXISTS scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id TEXT NOT NULL,
  prediction_id UUID NOT NULL REFERENCES predictions(id) ON DELETE CASCADE,
  points INTEGER NOT NULL DEFAULT 0,
  is_exact_match BOOLEAN NOT NULL DEFAULT FALSE,
  distance INTEGER NOT NULL DEFAULT 0,
  actual_home_score INTEGER NOT NULL,
  actual_away_score INTEGER NOT NULL,
  evaluated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, match_id)
);

-- 4. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_predictions_user_id ON predictions(user_id);
CREATE INDEX IF NOT EXISTS idx_predictions_match_id ON predictions(match_id);
CREATE INDEX IF NOT EXISTS idx_scores_user_id ON scores(user_id);
CREATE INDEX IF NOT EXISTS idx_scores_evaluated_at ON scores(evaluated_at);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 5. Row Level Security (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE scores ENABLE ROW LEVEL SECURITY;

-- Allow the service role to do everything (our API routes use service role key)
CREATE POLICY "Service role full access on users" ON users
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on predictions" ON predictions
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on scores" ON scores
  FOR ALL USING (true) WITH CHECK (true);

-- 6. Leaderboard view (for convenience)
CREATE OR REPLACE VIEW leaderboard_view AS
SELECT
  u.id AS user_id,
  u.name,
  u.email,
  COALESCE(SUM(s.points), 0) AS total_points,
  COUNT(s.id) AS matches_scored,
  COUNT(CASE WHEN s.is_exact_match THEN 1 END) AS exact_matches,
  COUNT(p.id) AS total_predictions
FROM users u
LEFT JOIN scores s ON s.user_id = u.id
LEFT JOIN predictions p ON p.user_id = u.id
GROUP BY u.id, u.name, u.email
ORDER BY total_points DESC;
