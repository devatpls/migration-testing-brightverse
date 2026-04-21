-- 1. New RPC: credit AED by inserting a wallet_transactions row only (no balance mutation)
CREATE OR REPLACE FUNCTION public.credit_aed(
  _user_id uuid,
  _amount integer,
  _type text,
  _reference_id uuid DEFAULT NULL,
  _description text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF _amount <= 0 THEN RETURN; END IF;

  INSERT INTO public.wallet_transactions (user_id, amount, type, reference_id, description)
  VALUES (_user_id, _amount, _type, _reference_id, _description);
END;
$$;

-- 2. Reconcile prior bad refunds: for each tournament_refund_aed transaction,
--    subtract the wrongly-inflated BP from wallets.balance and log a correction.
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT wt.user_id, wt.amount, wt.reference_id, wt.id AS original_tx_id
    FROM public.wallet_transactions wt
    WHERE wt.type = 'tournament_refund_aed'
      AND NOT EXISTS (
        SELECT 1 FROM public.wallet_transactions c
        WHERE c.type = 'admin_adjustment_bp_correction'
          AND c.reference_id = wt.reference_id
          AND c.user_id = wt.user_id
          AND c.amount = -wt.amount
      )
  LOOP
    -- Debit BP back out (clamped at 0 by trigger? prevent_negative_wallet raises if would go negative)
    UPDATE public.wallets
    SET balance = GREATEST(0, balance - r.amount),
        total_earned = GREATEST(0, total_earned - r.amount),
        updated_at = now()
    WHERE user_id = r.user_id;

    INSERT INTO public.wallet_transactions (user_id, amount, type, reference_id, description)
    VALUES (
      r.user_id,
      -r.amount,
      'admin_adjustment_bp_correction',
      r.reference_id,
      'Correction: AED refund was mistakenly credited as BP. Reversing BP credit.'
    );
  END LOOP;
END $$;