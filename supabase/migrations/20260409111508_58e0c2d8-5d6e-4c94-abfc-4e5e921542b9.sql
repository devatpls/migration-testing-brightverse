
-- RPC to deduct entry fee when joining a tournament
CREATE OR REPLACE FUNCTION public.deduct_entry_fee(
  _user_id uuid,
  _tournament_id uuid,
  _amount int,
  _tournament_name text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  current_balance int;
BEGIN
  IF _amount <= 0 THEN RETURN; END IF;

  SELECT balance INTO current_balance FROM wallets WHERE user_id = _user_id;
  IF current_balance IS NULL OR current_balance < _amount THEN
    RAISE EXCEPTION 'Insufficient BP balance';
  END IF;

  UPDATE wallets SET balance = balance - _amount, updated_at = now() WHERE user_id = _user_id;

  INSERT INTO wallet_transactions (user_id, amount, type, reference_id, description)
  VALUES (_user_id, -_amount, 'tournament_entry_bp', _tournament_id, 'BP entry fee for: ' || _tournament_name);
END;
$$;

-- RPC to handle leaving a tournament (revoke bonuses, refund entry fee)
CREATE OR REPLACE FUNCTION public.revoke_join_bonus(
  _user_id uuid,
  _tournament_id uuid,
  _tournament_name text,
  _entry_fee int DEFAULT 0
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Revoke 10 BP and 10 XP bonuses
  UPDATE wallets
  SET balance = GREATEST(0, balance - 10),
      xp = GREATEST(0, xp - 10),
      updated_at = now()
  WHERE user_id = _user_id;

  INSERT INTO wallet_transactions (user_id, amount, type, reference_id, description)
  VALUES (_user_id, -10, 'participation_bonus_revoked', _tournament_id, 'Revoked participation bonus (left): ' || _tournament_name);

  -- Refund entry fee if applicable
  IF _entry_fee > 0 THEN
    UPDATE wallets SET balance = balance + _entry_fee, updated_at = now() WHERE user_id = _user_id;

    INSERT INTO wallet_transactions (user_id, amount, type, reference_id, description)
    VALUES (_user_id, _entry_fee, 'tournament_entry_refund', _tournament_id, 'Refunded BP entry fee for: ' || _tournament_name);
  END IF;
END;
$$;
