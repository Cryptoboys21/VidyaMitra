-- 1. Move pg_net out of public via drop+recreate (it does not support SET SCHEMA)
CREATE SCHEMA IF NOT EXISTS extensions;
GRANT USAGE ON SCHEMA extensions TO postgres, service_role;

DROP EXTENSION IF EXISTS pg_net;
CREATE EXTENSION pg_net WITH SCHEMA extensions;

-- Update send_welcome_email_trigger to reference the new schema location
CREATE OR REPLACE FUNCTION public.send_welcome_email_trigger()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
BEGIN
  PERFORM extensions.http_post(
    url := 'https://xjpimmssjqiqoogrzgpg.supabase.co/functions/v1/send-welcome-email',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object(
      'userId', NEW.id,
      'userEmail', NEW.email,
      'userName', COALESCE(NEW.full_name, 'Student')
    )
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'send_welcome_email_trigger failed: %', SQLERRM;
  RETURN NEW;
END;
$function$;

-- 2. Lock down every SECURITY DEFINER function in public
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prosecdef = true
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
  END LOOP;
END
$$;

-- 3. Re-grant ONLY the three functions that the client legitimately calls
GRANT EXECUTE ON FUNCTION public.generate_referral_code() TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_parent_link(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_available_references(text, text, text, text) TO authenticated;