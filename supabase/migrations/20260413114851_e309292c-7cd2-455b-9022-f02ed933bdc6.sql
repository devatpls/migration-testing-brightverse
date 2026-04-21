ALTER TABLE public.wallet_transactions
DROP CONSTRAINT IF EXISTS wallet_transactions_type_check;

ALTER TABLE public.wallet_transactions
ADD CONSTRAINT wallet_transactions_type_check
CHECK (type IN (
  'match_win',
  'tournament_win',
  'payout',
  'admin_adjustment',
  'admin_bp_credit',
  'admin_aed_credit',
  'participation_bonus',
  'default_match_win',
  'tournament_entry_bp',
  'tournament_entry_refund',
  'participation_bonus_revoked',
  'shop_redemption'
));