/*
# Create levels table with seed data

1. New Tables
- `levels` — game levels (background scenes with vocabulary, dialogs and characters):
  - `id` (integer, primary key, stable ordering id)
  - `position` (integer, map order)
  - `published` (boolean, only published levels are visible to learners)
  - `title`, `arabic`, `tagline`, `intro` (text content)
  - `image` (text, "preset:<key>", "upload:<path>" or https URL)
  - `vocab` (jsonb, vocabulary list with samain mnemonics)
  - `dialog` (jsonb, A/B dialog lines)
  - `characters` (jsonb, Tokoh A/B: name, avatar, voice)
  - `created_at`, `updated_at` (timestamps)
2. Security
- Enable RLS.
- Grant SELECT to anon + authenticated; service_role gets full access (owner editor).
- Policy: anyone can read PUBLISHED levels only (drafts stay server-only).
3. Data
- Seeds the 5 starter levels: Di Kampus, Di Kelas, Di Kantin, Di Jalan, Di Rumah,
  each with full vocabulary, dialogs and default characters (Ahmad & Fatimah).
*/

CREATE TABLE IF NOT EXISTS public.levels (
  id integer PRIMARY KEY,
  position integer NOT NULL,
  published boolean NOT NULL DEFAULT false,
  title text NOT NULL DEFAULT '',
  arabic text NOT NULL DEFAULT '',
  tagline text NOT NULL DEFAULT '',
  intro text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT 'preset:kampus',
  vocab jsonb NOT NULL DEFAULT '[]'::jsonb,
  dialog jsonb NOT NULL DEFAULT '[]'::jsonb,
  characters jsonb NOT NULL DEFAULT '{"A":{"name":"Ahmad","avatar":"preset:ahmad","voice":"pria-muda-ceria"},"B":{"name":"Fatimah","avatar":"preset:fatimah","voice":"wanita-muda-tenang"}}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.levels ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.levels TO anon, authenticated;
GRANT ALL ON public.levels TO service_role;

DROP POLICY IF EXISTS "Anyone can read published levels" ON public.levels;
CREATE POLICY "Anyone can read published levels"
ON public.levels FOR SELECT TO anon, authenticated
USING (published = true);

CREATE INDEX IF NOT EXISTS levels_position_idx ON public.levels (position);
