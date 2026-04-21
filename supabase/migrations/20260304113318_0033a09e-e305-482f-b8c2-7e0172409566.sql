ALTER TABLE public.participants ADD COLUMN disqualified boolean NOT NULL DEFAULT false;

-- Allow admins to update participants (for disqualification)
CREATE POLICY "Admins can update participants"
ON public.participants
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));