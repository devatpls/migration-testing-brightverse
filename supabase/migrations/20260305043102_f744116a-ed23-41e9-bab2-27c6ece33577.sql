CREATE TABLE public.game_rule_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL,
  rules TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.game_rule_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view game rule templates"
ON public.game_rule_templates
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert game rule templates"
ON public.game_rule_templates
FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update game rule templates"
ON public.game_rule_templates
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_game_rule_templates_updated_at
BEFORE UPDATE ON public.game_rule_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();