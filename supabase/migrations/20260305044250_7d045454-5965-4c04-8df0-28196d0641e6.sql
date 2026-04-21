CREATE TABLE IF NOT EXISTS public.platform_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  title text NOT NULL DEFAULT 'BrightVerse Rules',
  rules text NOT NULL DEFAULT '',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.platform_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Platform rules are viewable by everyone" ON public.platform_rules;
CREATE POLICY "Platform rules are viewable by everyone"
ON public.platform_rules
FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Admins can insert platform rules" ON public.platform_rules;
CREATE POLICY "Admins can insert platform rules"
ON public.platform_rules
FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update platform rules" ON public.platform_rules;
CREATE POLICY "Admins can update platform rules"
ON public.platform_rules
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS update_platform_rules_updated_at ON public.platform_rules;
CREATE TRIGGER update_platform_rules_updated_at
BEFORE UPDATE ON public.platform_rules
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();