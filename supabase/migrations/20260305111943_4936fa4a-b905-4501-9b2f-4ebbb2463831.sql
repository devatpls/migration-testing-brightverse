
-- Add xp column to wallets
ALTER TABLE public.wallets ADD COLUMN IF NOT EXISTS xp integer NOT NULL DEFAULT 0;

-- Create award_xp function
CREATE OR REPLACE FUNCTION public.award_xp(_user_id uuid, _amount integer, _type text, _reference_id uuid DEFAULT NULL, _description text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Upsert wallet, incrementing xp only
  INSERT INTO public.wallets (user_id, xp)
  VALUES (_user_id, _amount)
  ON CONFLICT (user_id) DO UPDATE
  SET xp = wallets.xp + _amount,
      updated_at = now();
END;
$$;
