-- Fix overly permissive RLS policies on history tables
-- These should only allow authenticated users to insert, validated by the fact that performed_by/admin_id = auth.uid()

-- Drop the permissive policies
DROP POLICY IF EXISTS "Only system can insert history" ON public.tournament_history;
DROP POLICY IF EXISTS "Only system can insert match history" ON public.match_history;

-- Create proper policies that validate the performer
CREATE POLICY "Authenticated users can insert their own history"
ON public.tournament_history FOR INSERT
TO authenticated
WITH CHECK (performed_by = auth.uid());

CREATE POLICY "Authenticated users can insert their own match history"
ON public.match_history FOR INSERT
TO authenticated
WITH CHECK (performed_by = auth.uid());