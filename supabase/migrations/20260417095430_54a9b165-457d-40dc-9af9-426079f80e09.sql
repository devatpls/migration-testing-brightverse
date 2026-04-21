-- Add new columns to shop_items
ALTER TABLE public.shop_items
  ADD COLUMN IF NOT EXISTS image_urls text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Trigger to auto-update updated_at
DROP TRIGGER IF EXISTS update_shop_items_updated_at ON public.shop_items;
CREATE TRIGGER update_shop_items_updated_at
BEFORE UPDATE ON public.shop_items
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for shop item images (public)
INSERT INTO storage.buckets (id, name, public)
VALUES ('shop-item-images', 'shop-item-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
DROP POLICY IF EXISTS "Shop images are publicly viewable" ON storage.objects;
CREATE POLICY "Shop images are publicly viewable"
ON storage.objects FOR SELECT
USING (bucket_id = 'shop-item-images');

DROP POLICY IF EXISTS "Admins can upload shop images" ON storage.objects;
CREATE POLICY "Admins can upload shop images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'shop-item-images' AND public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update shop images" ON storage.objects;
CREATE POLICY "Admins can update shop images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'shop-item-images' AND public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete shop images" ON storage.objects;
CREATE POLICY "Admins can delete shop images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'shop-item-images' AND public.has_role(auth.uid(), 'admin'));