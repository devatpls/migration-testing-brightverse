CREATE POLICY "Wallets viewable by everyone for leaderboard"
ON public.wallets FOR SELECT
TO public
USING (true);