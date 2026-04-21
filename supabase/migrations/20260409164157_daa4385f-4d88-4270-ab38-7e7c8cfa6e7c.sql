
-- Replace the overly permissive match_history INSERT policy
DROP POLICY IF EXISTS "Authenticated users can insert their own match history" ON public.match_history;

CREATE POLICY "Participants can insert own match history"
  ON public.match_history
  FOR INSERT
  TO authenticated
  WITH CHECK (
    performed_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.id = match_history.match_id
      AND (m.player1_id = auth.uid() OR m.player2_id = auth.uid())
    )
  );
