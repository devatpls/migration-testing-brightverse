
-- Trigger to prevent wallets balance or xp from going below 0
CREATE OR REPLACE FUNCTION public.prevent_negative_wallet()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.balance < 0 THEN
    RAISE EXCEPTION 'Insufficient BP balance. Cannot go below 0.';
  END IF;
  IF NEW.xp < 0 THEN
    RAISE EXCEPTION 'XP cannot go below 0.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_negative_wallet
BEFORE INSERT OR UPDATE ON public.wallets
FOR EACH ROW
EXECUTE FUNCTION public.prevent_negative_wallet();
