ALTER TABLE public.matches
  ADD COLUMN no_show_claimed_at timestamptz,
  ADD COLUMN no_show_claimed_by uuid;