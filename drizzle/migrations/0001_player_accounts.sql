ALTER TABLE public.players ADD COLUMN name_key text;
ALTER TABLE public.players ADD COLUMN password_hash text;
ALTER TABLE public.players ADD COLUMN session_hash text;
ALTER TABLE public.players ADD COLUMN progress jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE UNIQUE INDEX players_name_key_idx ON public.players (name_key);
CREATE INDEX players_session_hash_idx ON public.players (session_hash);