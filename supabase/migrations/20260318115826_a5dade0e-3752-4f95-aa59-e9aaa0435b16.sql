
-- Replace the trigger function to use the anon key (available via GUC setting)
-- instead of the broken vault lookup
CREATE OR REPLACE FUNCTION public.trigger_email_on_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  anon_key text;
  supabase_url text;
BEGIN
  -- Use GUC settings that are always available in Supabase PostgreSQL
  anon_key := current_setting('supabase.anon_key', true);
  
  IF anon_key IS NULL OR anon_key = '' THEN
    RAISE WARNING '[trigger_email_on_notification] Could not read supabase.anon_key from GUC settings, skipping email';
    RETURN NEW;
  END IF;

  -- Build the URL from the project ref
  PERFORM net.http_post(
    url := 'https://jdhzdcfudsjhwbrhhfbk.supabase.co/functions/v1/send-email',
    body := jsonb_build_object('notification_id', NEW.id),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || anon_key,
      'X-Trigger-Source', 'db-notification-trigger'
    )
  );

  RETURN NEW;
END;
$function$;

-- Ensure only one trigger exists
DROP TRIGGER IF EXISTS on_notification_insert_send_email ON public.notifications;
DROP TRIGGER IF EXISTS trigger_email_on_notification ON public.notifications;
CREATE TRIGGER trigger_email_on_notification
  AFTER INSERT ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_email_on_notification();
