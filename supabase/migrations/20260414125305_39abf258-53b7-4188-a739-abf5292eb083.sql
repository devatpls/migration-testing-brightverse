
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _provider text;
  _notif_id uuid;
BEGIN
    -- Create profile
    INSERT INTO public.profiles (user_id, username, display_name)
    VALUES (
        NEW.id, 
        COALESCE(NEW.raw_user_meta_data->>'username', 'user_' || substr(NEW.id::text, 1, 8)),
        COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'username', 'Player')
    );
    
    -- Assign default user role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'user');

    -- Send welcome notification (in-app)
    _notif_id := gen_random_uuid();
    INSERT INTO public.notifications (id, user_id, type, title, message, link)
    VALUES (
        _notif_id,
        NEW.id,
        'welcome',
        'Welcome to BrightVerse!',
        'Your account is ready. Explore tournaments, earn BrightPoints, and climb the leaderboard!',
        '/tournaments'
    );

    -- For OAuth users (e.g. Google), send welcome email directly.
    -- Magic link users already receive a branded welcome email via send-magic-link.
    _provider := COALESCE(NEW.raw_app_meta_data->>'provider', 'email');
    IF _provider <> 'email' THEN
      PERFORM net.http_post(
        url := 'https://jdhzdcfudsjhwbrhhfbk.supabase.co/functions/v1/send-email',
        body := jsonb_build_object('notification_id', _notif_id),
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpkaHpkY2Z1ZHNqaHdicmhoZmJrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE1NjYwMjksImV4cCI6MjA4NzE0MjAyOX0.ULY_TcrVb1bcoY-KhF4xDqvTT94m1pPz7Q1NY4DDZrQ',
          'X-Trigger-Source', 'db-notification-trigger'
        )
      );
    END IF;
    
    RETURN NEW;
END;
$function$;
