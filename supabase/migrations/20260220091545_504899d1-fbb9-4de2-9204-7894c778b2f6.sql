
-- Create shop_items table
CREATE TABLE public.shop_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  cost_points integer NOT NULL,
  category text NOT NULL DEFAULT 'cosmetic',
  icon_name text,
  is_active boolean DEFAULT true,
  stock integer,
  created_at timestamptz DEFAULT now()
);

-- Create shop_redemptions table
CREATE TABLE public.shop_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  item_id uuid NOT NULL REFERENCES public.shop_items(id),
  points_spent integer NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.shop_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_redemptions ENABLE ROW LEVEL SECURITY;

-- RLS: shop_items
CREATE POLICY "Shop items viewable by all" ON public.shop_items FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage shop items" ON public.shop_items FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS: shop_redemptions
CREATE POLICY "Users can redeem" ON public.shop_redemptions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users see own redemptions" ON public.shop_redemptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins see all redemptions" ON public.shop_redemptions FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));

-- Seed initial shop items
INSERT INTO public.shop_items (name, description, cost_points, category, icon_name) VALUES
  ('Profile Badge — Champion', 'Exclusive Champion badge displayed on your profile forever', 500, 'badge', 'medal'),
  ('Profile Badge — Veteran', 'Veteran badge for experienced BrightVerse players', 250, 'badge', 'shield'),
  ('Username Color — Gold', 'Display your username in prestigious gold color', 1000, 'cosmetic', 'star'),
  ('Entry Ticket — Premium', 'Skip the queue for 1 premium tournament entry', 750, 'ticket', 'ticket'),
  ('BrightVerse Merch Voucher — 50 AED', 'Redeem for official BrightVerse merchandise', 2000, 'voucher', 'gift'),
  ('BrightVerse Cash — 10 AED', 'Convert your points into 10 AED real money', 1000, 'cash', 'coins');
