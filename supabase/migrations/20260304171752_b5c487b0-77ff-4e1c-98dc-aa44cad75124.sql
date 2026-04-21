ALTER TABLE public.bank_details
  ADD COLUMN country text NOT NULL DEFAULT 'AE',
  ADD COLUMN account_number text,
  ADD COLUMN routing_number text,
  ADD COLUMN sort_code text,
  ADD COLUMN ifsc_code text,
  ADD COLUMN branch_name text,
  ADD COLUMN bsb_number text;

ALTER TABLE public.bank_details ALTER COLUMN iban DROP NOT NULL;