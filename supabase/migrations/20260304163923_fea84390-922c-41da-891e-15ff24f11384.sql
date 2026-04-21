-- Create tournament_payments table to track Stripe checkout sessions
CREATE TABLE public.tournament_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  stripe_session_id text NOT NULL UNIQUE,
  amount_aed integer NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  in_game_username text,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE(tournament_id, user_id)
);

-- Enable RLS
ALTER TABLE public.tournament_payments ENABLE ROW LEVEL SECURITY;

-- Users can view their own payments
CREATE POLICY "Users can view own payments"
  ON public.tournament_payments FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Admins can view all payments
CREATE POLICY "Admins can view all payments"
  ON public.tournament_payments FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Service role inserts (from edge functions) - allow insert for authenticated users
-- The edge function uses service role key so RLS is bypassed there
-- But we allow users to insert their own pending payments
CREATE POLICY "Users can create own payments"
  ON public.tournament_payments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Allow updates (for webhook to mark as completed)
CREATE POLICY "Admins can update payments"
  ON public.tournament_payments FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));