CREATE OR REPLACE FUNCTION public.can_view_match_proof(object_path text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  uploader_id uuid;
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

  -- Only uploader can view (besides admins)
  IF uploader_id IS NOT NULL AND uploader_id = uid THEN RETURN true; END IF;

  RETURN false;
END;
$function$;