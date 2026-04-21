
-- Temporarily drop the FK constraint, insert mock players, then re-add it
ALTER TABLE public.participants DROP CONSTRAINT participants_user_id_fkey;

INSERT INTO public.participants (tournament_id, user_id, in_game_username, checked_in)
VALUES
  ('d7836ab7-8cd2-4b51-895f-41933692b133', 'b0000000-0000-0000-0000-000000000001', 'ProGamer_42', false),
  ('d7836ab7-8cd2-4b51-895f-41933692b133', 'b0000000-0000-0000-0000-000000000002', 'ShadowStrike', false),
  ('d7836ab7-8cd2-4b51-895f-41933692b133', 'b0000000-0000-0000-0000-000000000003', 'NightHawk_99', false),
  ('d7836ab7-8cd2-4b51-895f-41933692b133', 'b0000000-0000-0000-0000-000000000004', 'BlazeMaster', false),
  ('d7836ab7-8cd2-4b51-895f-41933692b133', 'b0000000-0000-0000-0000-000000000005', 'IcePhoenix', false),
  ('d7836ab7-8cd2-4b51-895f-41933692b133', 'b0000000-0000-0000-0000-000000000006', 'ThunderBolt_7', false),
  ('d7836ab7-8cd2-4b51-895f-41933692b133', 'b0000000-0000-0000-0000-000000000007', 'ViperKing', false);

ALTER TABLE public.participants ADD CONSTRAINT participants_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE NOT VALID;
