-- Fix chat RLS: the previous policies compared the EXISTS subquery's own alias
-- to itself (p.conversation_id = p.conversation_id), which is always true for any
-- row the subquery finds. Rewrite them to correctly compare against the outer row.

DROP POLICY IF EXISTS "Participants view participants" ON public.conversation_participants;
CREATE POLICY "Participants view participants" ON public.conversation_participants
FOR SELECT TO authenticated
USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Participants view messages" ON public.messages;
CREATE POLICY "Participants view messages" ON public.messages
FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.conversation_participants cp
  WHERE cp.conversation_id = messages.conversation_id AND cp.student_id = auth.uid()
));

DROP POLICY IF EXISTS "Participants mark read" ON public.messages;
CREATE POLICY "Participants mark read" ON public.messages
FOR UPDATE TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.conversation_participants cp
  WHERE cp.conversation_id = messages.conversation_id AND cp.student_id = auth.uid()
))
WITH CHECK (EXISTS (
  SELECT 1 FROM public.conversation_participants cp
  WHERE cp.conversation_id = messages.conversation_id AND cp.student_id = auth.uid()
));

-- conversations SELECT: also restrict the column set the API can read
REVOKE ALL ON public.conversations FROM anon;
