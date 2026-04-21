
-- Add check-in window and cancelled status support
ALTER TABLE public.tournaments 
  ADD COLUMN IF NOT EXISTS check_in_minutes integer NOT NULL DEFAULT 30;

-- Allow 'cancelled' as a tournament status
ALTER TYPE public.tournament_status ADD VALUE IF NOT EXISTS 'cancelled';
