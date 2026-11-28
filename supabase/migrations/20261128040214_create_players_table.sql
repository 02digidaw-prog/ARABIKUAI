/*
# Create players table

1. New Tables
- `players` — learner accounts for the Arabiku AI game:
  - `id` (uuid, primary key)
  - `name` (text, display name)
  - `name_key` (text, unique, lowercase name for login lookups)
  - `password_hash` (text, PBKDF2 hash; null = anonymous local-only player)
  - `security_question` (text, chosen question for self-service password reset)
  - `security_answer_hash` (text, PBKDF2 hash of the normalized answer)
  - `session_hash` (text, SHA-256 of the current session token; null = signed out)
  - `points` (integer, total points)
  - `levels_completed` (integer, number of passed levels)
  - `progress` (jsonb, per-level progress records)
  - `created_at`, `updated_at` (timestamps)
2. Security
- Enable RLS with NO policies: this table holds passwords and session tokens, so only
  trusted server code (service role) may read or write it. anon/authenticated get no grants.
3. Indexes
- Unique index on `name_key` (login lookup + duplicate-name protection).
- Index on `session_hash` (session-token lookups).
- Index on `points DESC` (leaderboard ordering).
*/

CREATE TABLE IF NOT EXISTS public.players (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  name_key text,
  password_hash text,
  security_question text,
  security_answer_hash text,
  session_hash text,
  points integer NOT NULL DEFAULT 0,
  levels_completed integer NOT NULL DEFAULT 0,
  progress jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;

GRANT ALL ON public.players TO service_role;

CREATE UNIQUE INDEX IF NOT EXISTS players_name_key_idx ON public.players (name_key);
CREATE INDEX IF NOT EXISTS players_session_hash_idx ON public.players (session_hash);
CREATE INDEX IF NOT EXISTS players_points_idx ON public.players (points DESC);
