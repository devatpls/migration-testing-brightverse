ALTER TABLE public.wallet_transactions DROP CONSTRAINT wallet_transactions_type_check;
ALTER TABLE public.wallet_transactions ADD CONSTRAINT wallet_transactions_type_check 
  CHECK (type = ANY (ARRAY['match_win','tournament_win','payout','admin_adjustment','admin_bp_credit','admin_aed_credit']));