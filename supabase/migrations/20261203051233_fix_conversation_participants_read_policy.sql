-- Chat needs each participant to read the OTHER participant rows in shared
-- conversations (for name/avatar display) while keeping rows private otherwise.
-- Correctly-qualified EXISTS form (no self-referential tautology).
DROP POLICY IF EXISTS "Participants view participants" ON public.conversation_participants;
CREATE POLICY "Participants view participants" ON public.conversation_participants
  FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.conversation_participants cp
      WHERE cp.conversation_id = conversation_participants.conversation_id
        AND cp.student_id = auth.uid()
    )
  );