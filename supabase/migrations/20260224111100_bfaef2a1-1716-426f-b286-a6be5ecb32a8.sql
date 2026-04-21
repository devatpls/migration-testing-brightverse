
-- Allow participants to check in (update their own checked_in status)
CREATE POLICY "Participants can check in"
  ON public.participants
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
