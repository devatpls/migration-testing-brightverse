
-- Add points configuration and cover image to tournaments
ALTER TABLE public.tournaments
ADD COLUMN points_per_match_win integer NOT NULL DEFAULT 10,
ADD COLUMN points_per_tournament_win integer NOT NULL DEFAULT 100,
ADD COLUMN cover_image_url text;

-- Create wallets table
CREATE TABLE public.wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  balance integer NOT NULL DEFAULT 0,
  total_earned integer NOT NULL DEFAULT 0,
  total_claimed integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own wallet" ON public.wallets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can insert wallets" ON public.wallets FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all wallets" ON public.wallets FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update wallets" ON public.wallets FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_wallets_updated_at BEFORE UPDATE ON public.wallets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create wallet transactions table
CREATE TABLE public.wallet_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount integer NOT NULL,
  type text NOT NULL CHECK (type IN ('match_win', 'tournament_win', 'payout', 'admin_adjustment')),
  reference_id uuid,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own transactions" ON public.wallet_transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all transactions" ON public.wallet_transactions FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "System can insert transactions" ON public.wallet_transactions FOR INSERT WITH CHECK (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

-- Create payout requests table
CREATE TABLE public.payout_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payout_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own payouts" ON public.payout_requests FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create payout requests" ON public.payout_requests FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all payouts" ON public.payout_requests FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update payouts" ON public.payout_requests FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_payout_requests_updated_at BEFORE UPDATE ON public.payout_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to award points to a user
CREATE OR REPLACE FUNCTION public.award_points(
  _user_id uuid,
  _amount integer,
  _type text,
  _reference_id uuid DEFAULT NULL,
  _description text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Upsert wallet
  INSERT INTO public.wallets (user_id, balance, total_earned)
  VALUES (_user_id, _amount, _amount)
  ON CONFLICT (user_id) DO UPDATE
  SET balance = wallets.balance + _amount,
      total_earned = wallets.total_earned + _amount,
      updated_at = now();

  -- Record transaction
  INSERT INTO public.wallet_transactions (user_id, amount, type, reference_id, description)
  VALUES (_user_id, _amount, _type, _reference_id, _description);
END;
$$;

-- Create storage bucket for tournament covers
INSERT INTO storage.buckets (id, name, public) VALUES ('tournament-covers', 'tournament-covers', true);

CREATE POLICY "Anyone can view tournament covers" ON storage.objects FOR SELECT USING (bucket_id = 'tournament-covers');
CREATE POLICY "Admins can upload tournament covers" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'tournament-covers' AND has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update tournament covers" ON storage.objects FOR UPDATE USING (bucket_id = 'tournament-covers' AND has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete tournament covers" ON storage.objects FOR DELETE USING (bucket_id = 'tournament-covers' AND has_role(auth.uid(), 'admin'::app_role));
