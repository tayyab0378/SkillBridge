/*
# Single shared meeting link per session

1. Purpose
- Ensures each confirmed online session has exactly ONE meeting link that both
  participants share. The link is derived deterministically from the session
  id, so it is impossible for the requester and receiver to generate two
  different links for the same session.

2. New function
- `ensure_session_meeting_link(p_session_id uuid) RETURNS text`:
  SECURITY DEFINER, pinned search_path. Verifies the caller is the requester
  or receiver of the session, then returns the existing meeting link if one
  is already stored, otherwise stores and returns
  `https://meet.jit.si/skillbridge-<session-id-without-dashes>`.
  Re-running for the same session always returns the SAME link (reuse, never
  a second link).

3. Security
- EXECUTE revoked from PUBLIC and anon, granted to authenticated only.
- Non-participants get an exception; RLS on session_requests stays unchanged.
*/

CREATE OR REPLACE FUNCTION public.ensure_session_meeting_link(p_session_id uuid)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_requester uuid;
  v_receiver uuid;
  v_link text;
BEGIN
  SELECT requester_id, receiver_id, meeting_link
    INTO v_requester, v_receiver, v_link
  FROM public.session_requests
  WHERE id = p_session_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Session not found';
  END IF;

  IF auth.uid() IS DISTINCT FROM v_requester AND auth.uid() IS DISTINCT FROM v_receiver THEN
    RAISE EXCEPTION 'Only session participants can manage the meeting link';
  END IF;

  IF COALESCE(v_link, '') = '' THEN
    v_link := 'https://meet.jit.si/skillbridge-' || replace(p_session_id::text, '-', '');
    UPDATE public.session_requests SET meeting_link = v_link WHERE id = p_session_id;
  END IF;

  RETURN v_link;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.ensure_session_meeting_link(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_session_meeting_link(uuid) TO authenticated;