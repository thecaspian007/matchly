-- 1. Add timezone and avatar to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS timezone TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- 2. Add competition reference to predictions table
ALTER TABLE predictions ADD COLUMN IF NOT EXISTS competition_id TEXT;
ALTER TABLE predictions ADD COLUMN IF NOT EXISTS competition_name TEXT;

-- 3. Create buckets for avatars
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT DO NOTHING;

-- 4. Set up policies for avatars bucket
CREATE POLICY "Avatar images are publicly accessible."
  ON storage.objects FOR SELECT
  USING ( bucket_id = 'avatars' );

CREATE POLICY "Anyone can upload an avatar."
  ON storage.objects FOR INSERT
  WITH CHECK ( bucket_id = 'avatars' );

CREATE POLICY "Anyone can update an avatar."
  ON storage.objects FOR UPDATE
  WITH CHECK ( bucket_id = 'avatars' );

CREATE POLICY "Anyone can delete an avatar."
  ON storage.objects FOR DELETE
  USING ( bucket_id = 'avatars' );

-- 5. Add streak tracking
ALTER TABLE users ADD COLUMN IF NOT EXISTS current_streak INT DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_prediction_date TIMESTAMP WITH TIME ZONE;
ALTER TABLE predictions ADD COLUMN IF NOT EXISTS sport_category TEXT DEFAULT 'soccer';
ALTER TABLE predictions ADD COLUMN IF NOT EXISTS predicted_winner TEXT;
