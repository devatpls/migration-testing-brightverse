
-- Fix: Allow participants to update match status to pending_review
-- The current policy's USING expression is also used as WITH CHECK,
-- which blocks the update because 'pending_review' isn't in the allowed list.
DROP POLICY "Match participants can upload proof" ON public.matches;

CREATE POLICY "Match participants can upload proof"
ON public.matches
FOR UPDATE
USING (
  ((auth.uid() = player1_id) OR (auth.uid() = player2_id))
  AND (status = ANY (ARRAY['pending'::match_status, 'in_progress'::match_status, 'rejected'::match_status]))
)
WITH CHECK (
  ((auth.uid() = player1_id) OR (auth.uid() = player2_id))
  AND (status = ANY (ARRAY['pending'::match_status, 'in_progress'::match_status, 'rejected'::match_status, 'pending_review'::match_status]))
);

-- Add storage policies for match-proofs bucket so authenticated users can upload
CREATE POLICY "Authenticated users can upload match proofs"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'match-proofs' AND auth.role() = 'authenticated');

CREATE POLICY "Match proofs are publicly readable"
ON storage.objects
FOR SELECT
USING (bucket_id = 'match-proofs');
