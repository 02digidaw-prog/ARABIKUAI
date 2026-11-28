CREATE TABLE public.players (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  points integer NOT NULL DEFAULT 0,
  levels_completed integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.players TO service_role;

ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
-- No policies: only trusted server code (service role) reads/writes this table.

CREATE INDEX players_points_idx ON public.players (points DESC);