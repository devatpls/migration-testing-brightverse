ALTER TABLE public.tournaments 
  ADD COLUMN entry_fee_points integer NOT NULL DEFAULT 0,
  ADD COLUMN entry_fee_aed integer NOT NULL DEFAULT 0;