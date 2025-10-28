-- Enable pg_net extension for HTTP requests (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Create simplified function to send welcome email on user signup
CREATE OR REPLACE FUNCTION public.send_welcome_email_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Call edge function to send welcome email (async, fire and forget)
  PERFORM net.http_post(
    url := 'https://xjpimmssjqiqoogrzgpg.supabase.co/functions/v1/send-welcome-email',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object(
      'userId', NEW.id,
      'userEmail', NEW.email,
      'userName', COALESCE(NEW.full_name, 'Student')
    )
  );
  
  RETURN NEW;
END;
$$;

-- Create trigger to send welcome email after profile is created
DROP TRIGGER IF EXISTS on_profile_created_send_welcome ON public.profiles;
CREATE TRIGGER on_profile_created_send_welcome
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.send_welcome_email_trigger();