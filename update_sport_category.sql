-- Add sport_category to predictions
ALTER TABLE predictions ADD COLUMN IF NOT EXISTS sport_category TEXT DEFAULT 'soccer';
