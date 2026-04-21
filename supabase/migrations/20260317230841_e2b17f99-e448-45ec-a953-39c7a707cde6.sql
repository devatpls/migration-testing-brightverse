-- Remove duplicate triggers on notifications table, keep only one
DROP TRIGGER IF EXISTS trigger_email_on_notification ON public.notifications;
DROP TRIGGER IF EXISTS on_notification_created ON public.notifications;

-- Recreate single trigger
CREATE TRIGGER trigger_email_on_notification
  AFTER INSERT ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_email_on_notification();