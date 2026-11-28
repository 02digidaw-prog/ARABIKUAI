ALTER TABLE public.players ADD COLUMN IF NOT EXISTS security_question text;
ALTER TABLE public.players ADD COLUMN IF NOT EXISTS security_answer_hash text;