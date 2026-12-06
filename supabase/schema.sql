-- Marvel Timeline Scramble: Rebuild the Multiverse
-- Supabase PostgreSQL Schema & Realtime Setup

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. MCU Titles Catalog
CREATE TABLE IF NOT EXISTS titles (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Movie', 'Series')),
  saga TEXT NOT NULL CHECK (saga IN ('Infinity Saga', 'Multiverse Saga')),
  phase TEXT NOT NULL DEFAULT 'Phase 1',
  release_date DATE NOT NULL,
  release_year INTEGER GENERATED ALWAYS AS (EXTRACT(YEAR FROM release_date)::INTEGER) STORED,
  poster_url TEXT DEFAULT '',
  accent_color TEXT DEFAULT '#a855f7',
  code_tag TEXT DEFAULT 'MCU',
  difficulty_tier TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty_tier IN ('easy', 'medium', 'hard')),
  is_tiebreaker BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Game Settings / Event Configuration (singleton row id = 1)
CREATE TABLE IF NOT EXISTS game_config (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  event_title TEXT NOT NULL DEFAULT 'MARVEL TIMELINE SCRAMBLE',
  event_status TEXT NOT NULL DEFAULT 'active' CHECK (event_status IN ('lobby', 'active', 'paused', 'ended')),
  countdown_target TIMESTAMPTZ,
  game_mode TEXT NOT NULL DEFAULT 'infinity_saga' CHECK (game_mode IN ('infinity_saga', 'multiverse_saga', 'complete_mcu', 'mystery_challenge', 'custom')),
  difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  card_count INTEGER NOT NULL DEFAULT 10,
  timer_seconds INTEGER NOT NULL DEFAULT 600,
  speed_bonus_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  speed_bonus_threshold_seconds INTEGER NOT NULL DEFAULT 180,
  require_access_code BOOLEAN NOT NULL DEFAULT FALSE,
  access_code TEXT DEFAULT '',
  selected_title_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  shuffle_seed INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Participants
CREATE TABLE IF NOT EXISTS participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  department TEXT DEFAULT '',
  participant_code TEXT NOT NULL UNIQUE,
  session_token TEXT NOT NULL,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Attempts & Submissions
CREATE TABLE IF NOT EXISTS attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  game_mode TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ready' CHECK (status IN ('ready', 'in_progress', 'submitted', 'expired')),
  title_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  draft_order JSONB NOT NULL DEFAULT '[]'::jsonb,
  submitted_order JSONB DEFAULT '[]'::jsonb,
  correct_order JSONB DEFAULT '[]'::jsonb,
  shuffle_count INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  base_points INTEGER NOT NULL DEFAULT 0,
  full_bonus INTEGER NOT NULL DEFAULT 0,
  speed_bonus INTEGER NOT NULL DEFAULT 0,
  tiebreaker_points INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  total_count INTEGER NOT NULL DEFAULT 0,
  accuracy NUMERIC(5,2) NOT NULL DEFAULT 0,
  completion_seconds INTEGER DEFAULT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 600,
  started_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attempts_participant ON attempts(participant_id);
CREATE INDEX IF NOT EXISTS idx_attempts_status_score ON attempts(status, score DESC, correct_count DESC, completion_seconds ASC);
CREATE INDEX IF NOT EXISTS idx_titles_release_date ON titles(release_date ASC);

-- Insert default config row
INSERT INTO game_config (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- Enable Realtime on attempts and game_config in Supabase
ALTER PUBLICATION supabase_realtime ADD TABLE attempts;
ALTER PUBLICATION supabase_realtime ADD TABLE game_config;
ALTER PUBLICATION supabase_realtime ADD TABLE participants;
