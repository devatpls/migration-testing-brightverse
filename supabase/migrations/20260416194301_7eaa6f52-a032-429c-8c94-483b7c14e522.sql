-- 1. Make match-proofs bucket private
UPDATE storage.buckets SET public = false WHERE id = 'match-proofs';

-- 2. Drop existing public SELECT policies
DROP POLICY IF EXISTS "Anyone can view match proofs" ON storage.objects;
DROP POLICY IF EXISTS "Match proofs are publicly readable" ON storage.objects;

-- 3. Helper function to determine if current user may view a given match proof object
CREATE OR REPLACE FUNCTION public.can_view_match_proof(object_path text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uploader_id uuid;
  match_tournament uuid;
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RETURN false; END IF;

  -- Admins can always view
  IF public.has_role(uid, 'admin') THEN RETURN true; END IF;

  -- Path is shaped like "<userId>/<matchId>-<ts>.<ext>"
  BEGIN
    uploader_id := split_part(object_path, '/', 1)::uuid;
  EXCEPTION WHEN others THEN
    uploader_id := NULL;
  END;

  -- Uploader can view
  IF uploader_id IS NOT NULL AND uploader_id = uid THEN RETURN true; END IF;

  -- Find the related match (proof_image_url stores either full URL or path; both end with the object name)
  SELECT m.tournament_id INTO match_tournament
  FROM public.matches m
  WHERE m.proof_image_url LIKE '%' || object_path
  LIMIT 1;

  IF match_tournament IS NULL THEN RETURN false; END IF;

  -- Tournament participants can view
  RETURN EXISTS (
    SELECT 1 FROM public.participants p
    WHERE p.tournament_id = match_tournament AND p.user_id = uid
  );
END;
$$;

-- 4. New restricted SELECT policy on storage.objects for match-proofs
CREATE POLICY "Match proofs viewable by participants admins and uploader"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'match-proofs'
  AND public.can_view_match_proof(name)
);

-- 5. Backfill: convert any full public URL stored in proof_image_url to relative storage path
UPDATE public.matches
SET proof_image_url = regexp_replace(proof_image_url, '^.*/match-proofs/', '')
WHERE proof_image_url LIKE '%/match-proofs/%';

UPDATE public.match_history
SET proof_image_url = regexp_replace(proof_image_url, '^.*/match-proofs/', '')
WHERE proof_image_url LIKE '%/match-proofs/%';