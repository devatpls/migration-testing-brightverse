
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

    -- Send welcome notification
    PERFORM public.notify_user(
        NEW.id,
        'welcome',
        'Welcome to BrightVerse!',
        'Your account is ready. Explore tournaments, earn BrightPoints, and climb the leaderboard!',
        '/tournaments'
    );
    
    RETURN NEW;
END;
$function$;
