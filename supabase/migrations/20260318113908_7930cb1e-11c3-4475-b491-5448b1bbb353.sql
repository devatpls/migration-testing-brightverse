
-- Update trigger function to use service_role key instead of anon key
CREATE OR REPLACE FUNCTION public.trigger_email_on_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  service_key text;
BEGIN
  -- Read the service role key from Vault
  SELECT decrypted_secret INTO service_key
  FROM vault.decrypted_secrets
  WHERE name = 'service_role_key'
  LIMIT 1;

  -- If no vault secret, fall back to supabase_service_role_key (auto-populated)
  IF service_key IS NULL THEN
    SELECT decrypted_secret INTO service_key
    FROM vault.decrypted_secrets
    WHERE name = 'supabase_service_role_key'
    LIMIT 1;
  END IF;

  IF service_key IS NULL THEN
    RAISE WARNING '[trigger_email_on_notification] No service role key found in vault, skipping email';
    RETURN NEW;
  END IF;

  PERFORM net.http_post(
    url := 'https://jdhzdcfudsjhwbrhhfbk.supabase.co/functions/v1/send-email',
    body := jsonb_build_object('notification_id', NEW.id),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || service_key
    )
  );

  RETURN NEW;
END;
$function$;

-- Drop duplicate trigger if it exists
DROP TRIGGER IF EXISTS on_notification_insert_send_email ON public.notifications;

-- Ensure the correct trigger exists
DROP TRIGGER IF EXISTS trigger_email_on_notification ON public.notifications;
CREATE TRIGGER trigger_email_on_notification
  AFTER INSERT ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_email_on_notification();
