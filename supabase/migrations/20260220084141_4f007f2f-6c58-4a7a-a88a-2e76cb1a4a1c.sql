
ALTER TABLE public.tournaments
  ADD COLUMN IF NOT EXISTS prize_1st_points integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS prize_1st_aed     integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS prize_2nd_points  integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS prize_2nd_aed     integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS prize_3rd_points  integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS prize_3rd_aed     integer DEFAULT 0;
