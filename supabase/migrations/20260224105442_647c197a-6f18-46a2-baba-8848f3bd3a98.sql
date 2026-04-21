ALTER TABLE public.tournaments 
  ADD COLUMN match_duration_minutes integer NOT NULL DEFAULT 30,
  ADD COLUMN result_submission_minutes integer NOT NULL DEFAULT 30;