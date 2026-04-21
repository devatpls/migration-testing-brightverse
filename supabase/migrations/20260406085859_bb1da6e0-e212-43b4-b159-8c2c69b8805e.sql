CREATE OR REPLACE FUNCTION public.trigger_email_on_notification()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Skip sending email for welcome notifications (handled by send-magic-link)
  IF NEW.type = 'welcome' THEN
    RETURN NEW;
  END IF;

  PERFORM net.http_post(
    url := 'https://jdhzdcfudsjhwbrhhfbk.supabase.co/functions/v1/send-email',
    body := jsonb_build_object('notification_id', NEW.id),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpkaHpkY2Z1ZHNqaHdicmhoZmJrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE1NjYwMjksImV4cCI6MjA4NzE0MjAyOX0.ULY_TcrVb1bcoY-KhF4xDqvTT94m1pPz7Q1NY4DDZrQ',
      'X-Trigger-Source', 'db-notification-trigger'
    )
  );
  RETURN NEW;
END;
$function$;