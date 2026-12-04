-- Pin search_path on all SECURITY DEFINER functions (prevents search-path hijacking)
ALTER FUNCTION public.set_updated_at() SET search_path = '';
ALTER FUNCTION public.handle_new_user() SET search_path = '';
ALTER FUNCTION public.notify_on_feedback() SET search_path = '';
ALTER FUNCTION public.notify_on_message() SET search_path = '';
ALTER FUNCTION public.notify_on_request_insert() SET search_path = '';
ALTER FUNCTION public.notify_on_request_status() SET search_path = '';
ALTER FUNCTION public.ensure_skill(text, text) SET search_path = '';
ALTER FUNCTION public.is_admin() SET search_path = '';
ALTER FUNCTION public.start_conversation(uuid) SET search_path = '';

-- Trigger functions are fired internally only; no role should call them via the Data API
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_on_feedback() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_on_message() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_on_request_insert() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_on_request_status() FROM PUBLIC, anon, authenticated;

-- Intentionally callable RPCs: authenticated only, never anon
REVOKE EXECUTE ON FUNCTION public.ensure_skill(text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.start_conversation(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
