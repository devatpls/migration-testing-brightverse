
-- Prevent non-admin participants from updating columns other than checked_in
CREATE OR REPLACE FUNCTION public.restrict_participant_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Allow admins to update any column
  IF public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  -- For regular users, only allow checked_in to change
  IF NEW.disqualified IS DISTINCT FROM OLD.disqualified THEN
    RAISE EXCEPTION 'You are not allowed to change disqualification status';
  END IF;

  IF NEW.seed IS DISTINCT FROM OLD.seed THEN
    RAISE EXCEPTION 'You are not allowed to change seed';
  END IF;

  IF NEW.in_game_username IS DISTINCT FROM OLD.in_game_username THEN
    RAISE EXCEPTION 'You are not allowed to change in-game username after joining';
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'You are not allowed to change user_id';
  END IF;

  IF NEW.tournament_id IS DISTINCT FROM OLD.tournament_id THEN
    RAISE EXCEPTION 'You are not allowed to change tournament_id';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER restrict_participant_update_trigger
BEFORE UPDATE ON public.participants
FOR EACH ROW
EXECUTE FUNCTION public.restrict_participant_update();
