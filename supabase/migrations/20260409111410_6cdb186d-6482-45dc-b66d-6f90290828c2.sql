
-- 1. Fix wallet_transactions: remove user self-insert, keep admin-only
DROP POLICY IF EXISTS "System can insert transactions" ON public.wallet_transactions;
CREATE POLICY "Only admins can insert transactions"
  ON public.wallet_transactions
  FOR INSERT
  TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- 2. Fix match-proofs storage: scope INSERT to user's folder & remove duplicate
DROP POLICY IF EXISTS "Authenticated users can upload match proofs" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload proofs" ON storage.objects;
CREATE POLICY "Authenticated users can upload match proofs"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'match-proofs'
    AND (auth.uid())::text = (storage.foldername(name))[1]
  );

-- 3. Fix wallets public exposure: replace blanket SELECT with xp-only view
DROP POLICY IF EXISTS "Wallets viewable by everyone for leaderboard" ON public.wallets;

-- Create a secure function to get leaderboard data (xp only)
CREATE OR REPLACE FUNCTION public.get_leaderboard(limit_count int DEFAULT 50)
RETURNS TABLE(user_id uuid, xp int)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT w.user_id, w.xp
  FROM public.wallets w
  ORDER BY w.xp DESC
  LIMIT limit_count;
$$;

-- 4. Fix audit log: ensure admin_id matches the inserting user
DROP POLICY IF EXISTS "Only system can insert audit logs" ON public.admin_audit_log;
CREATE POLICY "Admins can insert own audit logs"
  ON public.admin_audit_log
  FOR INSERT
  TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role)
    AND admin_id = auth.uid()
  );
