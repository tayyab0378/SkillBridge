/*
# Fix chat RLS recursion with a security-definer membership helper

1. Problem
- The "Participants view participants" policy used an EXISTS subquery on the
  same table (conversation_participants), which Postgres rejects with
  "42P17: infinite recursion detected in policy for relation".

2. Changes
- New function `is_conversation_participant(p_conversation_id uuid)`:
  SECURITY DEFINER, STABLE, pinned search_path. Returns whether the current
  user (auth.uid()) participates in the given conversation. Because it runs
  as the table owner, it bypasses RLS and can be called safely from policies
  on conversation_participants, conversations, and messages.
- EXECUTE revoked from PUBLIC/anon, granted to authenticated only.

3. Security
- No new access granted beyond authenticated; the helper only answers
  "am I a participant of conversation X?" for the caller's own uid.
*/

CREATE OR REPLACE FUNCTION public.is_conversation_participant(p_conversation_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.conversation_participants
    WHERE conversation_id = p_conversation_id
      AND student_id = auth.uid()
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_conversation_participant(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_conversation_participant(uuid) TO authenticated;

-- Participants: see own rows, plus the other participant rows of shared conversations
DROP POLICY IF EXISTS "Participants view participants" ON public.conversation_participants;
CREATE POLICY "Participants view participants" ON public.conversation_participants
  FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR public.is_conversation_participant(conversation_participants.conversation_id)
  );

-- Conversations: only conversations the user participates in
DROP POLICY IF EXISTS "Participants view conversations" ON public.conversations;
CREATE POLICY "Participants view conversations" ON public.conversations
  FOR SELECT TO authenticated
  USING (public.is_conversation_participant(conversations.id));

-- Messages: read, send, and mark-read restricted to conversation participants
DROP POLICY IF EXISTS "Participants view messages" ON public.messages;
CREATE POLICY "Participants view messages" ON public.messages
  FOR SELECT TO authenticated
  USING (public.is_conversation_participant(messages.conversation_id));

DROP POLICY IF EXISTS "Participants send messages" ON public.messages;
CREATE POLICY "Participants send messages" ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND public.is_conversation_participant(messages.conversation_id)
  );

DROP POLICY IF EXISTS "Participants mark read" ON public.messages;
CREATE POLICY "Participants mark read" ON public.messages
  FOR UPDATE TO authenticated
  USING (public.is_conversation_participant(messages.conversation_id))
  WITH CHECK (public.is_conversation_participant(messages.conversation_id));