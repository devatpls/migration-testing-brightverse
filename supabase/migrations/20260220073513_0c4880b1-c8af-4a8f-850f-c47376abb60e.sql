
-- Remove Challonge columns from tournaments
ALTER TABLE public.tournaments
  DROP COLUMN IF EXISTS challonge_tournament_id,
  DROP COLUMN IF EXISTS challonge_url;

-- Remove Challonge column from participants
ALTER TABLE public.participants
  DROP COLUMN IF EXISTS challonge_participant_id;

-- Remove Challonge columns from matches
ALTER TABLE public.matches
  DROP COLUMN IF EXISTS challonge_match_id,
  DROP COLUMN IF EXISTS player1_challonge_id,
  DROP COLUMN IF EXISTS player2_challonge_id;
