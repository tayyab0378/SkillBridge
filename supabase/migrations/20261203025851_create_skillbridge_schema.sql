/*
# SkillBridge initial schema – profiles, skills, sessions, chat, feedback, notifications, blogs

1. New Tables
- profiles: student directory (auth-linked): name, avatar, university, campus, city, degree, semester, bio, learning mode, admin flag.
- skills: skill catalog (name, category, description).
- student_skills: join of student -> skill with type (teach/learn), proficiency, description.
- availability: weekly availability slots per student.
- session_requests: full booking workflow (online/in-person, statuses pending..cancelled, meeting link/location, alternative proposals).
- conversations + conversation_participants + messages: private 1-to-1 chat.
- feedback: post-session ratings/reviews (one per reviewer per session).
- notifications: per-user notifications created by database triggers.
- contact_messages: contact form submissions (insert-only for users).
- blog_posts: articles with draft/published status; students read published, admins manage.

2. Security
- RLS enabled on every table.
- Profiles/skills/directory data readable publicly (anon + authenticated); writes owner-scoped.
- Session requests, messages, conversations, notifications, feedback restricted to authenticated users; chat strictly participant-scoped; read_at-only column update on messages.
- Contact messages insert-only (never publicly readable).
- Blog posts: public read of published; authors/admins manage drafts.
- SECURITY DEFINER helpers: handle_new_user (auto profile on signup), start_conversation, ensure_skill, is_admin.
- Avatars storage bucket with per-user folder writes.

3. Realtime
- messages, notifications, session_requests, conversation_participants added to supabase_realtime publication.

4. Sample data
- Three published sample blog posts clearly labeled as sample content.
*/

-- ============ PROFILES ============
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  avatar_url text,
  university text NOT NULL DEFAULT '',
  campus text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  degree text NOT NULL DEFAULT '',
  semester int NOT NULL DEFAULT 1 CHECK (semester >= 1 AND semester <= 12),
  bio text NOT NULL DEFAULT '',
  learning_mode text NOT NULL DEFAULT 'both' CHECK (learning_mode IN ('online','in_person','both')),
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============ SKILLS ============
CREATE TABLE IF NOT EXISTS public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS skills_name_category_key ON public.skills (lower(name), category);

CREATE TABLE IF NOT EXISTS public.student_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_id uuid NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  skill_type text NOT NULL CHECK (skill_type IN ('teach','learn')),
  proficiency text NOT NULL DEFAULT 'beginner' CHECK (proficiency IN ('beginner','intermediate','advanced','expert')),
  description text NOT NULL DEFAULT '',
  experience text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, skill_id, skill_type)
);
CREATE INDEX IF NOT EXISTS idx_student_skills_student ON public.student_skills (student_id);
CREATE INDEX IF NOT EXISTS idx_student_skills_skill ON public.student_skills (skill_id);

CREATE TABLE IF NOT EXISTS public.availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  available_day text NOT NULL CHECK (available_day IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')),
  start_time time NOT NULL,
  end_time time NOT NULL,
  timezone text NOT NULL DEFAULT 'UTC',
  UNIQUE (student_id, available_day, start_time)
);

-- ============ SESSION REQUESTS ============
CREATE TABLE IF NOT EXISTS public.session_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_id uuid REFERENCES public.skills(id) ON DELETE SET NULL,
  skill_title text NOT NULL DEFAULT '',
  session_mode text NOT NULL DEFAULT 'online' CHECK (session_mode IN ('online','in_person')),
  proposed_date date NOT NULL,
  proposed_start_time time NOT NULL,
  proposed_end_time time,
  meeting_link text NOT NULL DEFAULT '',
  meeting_location text NOT NULL DEFAULT '',
  alternative_date date,
  alternative_start_time time,
  alternative_end_time time,
  message text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined','alternative_proposed','confirmed','completed','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_session_requests_requester ON public.session_requests (requester_id);
CREATE INDEX IF NOT EXISTS idx_session_requests_receiver ON public.session_requests (receiver_id);
CREATE INDEX IF NOT EXISTS idx_session_requests_status ON public.session_requests (status);

-- ============ CHAT ============
CREATE TABLE IF NOT EXISTS public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.conversation_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  UNIQUE (conversation_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_participants_student ON public.conversation_participants (student_id);

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages (conversation_id, created_at);

-- ============ FEEDBACK / NOTIFICATIONS / CONTACT / BLOG ============
CREATE TABLE IF NOT EXISTS public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.session_requests(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating int NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, reviewer_id)
);
CREATE INDEX IF NOT EXISTS idx_feedback_receiver ON public.feedback (receiver_id);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL DEFAULT '',
  related_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  excerpt text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  cover_image text,
  category text NOT NULL DEFAULT 'Learning Tips',
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_blog_posts_status ON public.blog_posts (status, published_at DESC);

-- ============ HELPER FUNCTIONS ============
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin);
$$;

CREATE OR REPLACE FUNCTION public.ensure_skill(p_name text, p_category text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sid uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT id INTO sid FROM public.skills WHERE lower(name) = lower(trim(p_name)) AND category = p_category LIMIT 1;
  IF sid IS NULL THEN
    INSERT INTO public.skills (name, category) VALUES (trim(p_name), p_category) RETURNING id INTO sid;
  END IF;
  RETURN sid;
END; $$;

CREATE OR REPLACE FUNCTION public.start_conversation(other_student uuid)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); conv uuid;
BEGIN
  IF me IS NULL OR other_student IS NULL OR me = other_student THEN
    RAISE EXCEPTION 'Invalid conversation participants';
  END IF;
  SELECT c.id INTO conv
  FROM public.conversations c
  JOIN public.conversation_participants p1 ON p1.conversation_id = c.id AND p1.student_id = me
  JOIN public.conversation_participants p2 ON p2.conversation_id = c.id AND p2.student_id = other_student
  LIMIT 1;
  IF conv IS NULL THEN
    INSERT INTO public.conversations DEFAULT VALUES RETURNING id INTO conv;
    INSERT INTO public.conversation_participants (conversation_id, student_id) VALUES (conv, me), (conv, other_student);
  END IF;
  RETURN conv;
END; $$;

-- Auto-create a profile whenever a new auth user signs up (data comes from signup metadata)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, university, campus, city, degree, semester)
  VALUES (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'university', ''),
    coalesce(new.raw_user_meta_data->>'campus', ''),
    coalesce(new.raw_user_meta_data->>'city', ''),
    coalesce(new.raw_user_meta_data->>'degree', ''),
    greatest(1, least(12, coalesce((new.raw_user_meta_data->>'semester')::int, 1)))
  );
  RETURN new;
END; $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Keep updated_at fresh
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_requests_updated_at ON public.session_requests;
CREATE TRIGGER trg_requests_updated_at BEFORE UPDATE ON public.session_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_blogs_updated_at ON public.blog_posts;
CREATE TRIGGER trg_blogs_updated_at BEFORE UPDATE ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ NOTIFICATION TRIGGERS (SECURITY DEFINER so only the system can create notifications) ============
CREATE OR REPLACE FUNCTION public.notify_on_request_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (user_id, type, title, message, related_id)
  VALUES (new.receiver_id, 'session_request', 'New session request',
    'You received a session request for "' || new.skill_title || '".', new.id);
  RETURN new;
END; $$;
DROP TRIGGER IF EXISTS trg_request_insert ON public.session_requests;
CREATE TRIGGER trg_request_insert AFTER INSERT ON public.session_requests
FOR EACH ROW EXECUTE FUNCTION public.notify_on_request_insert();

CREATE OR REPLACE FUNCTION public.notify_on_request_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target uuid; title text; msg text;
BEGIN
  IF new.status = old.status THEN RETURN new; END IF;
  IF new.status IN ('accepted','declined','alternative_proposed') THEN target := old.requester_id;
  ELSIF new.status IN ('confirmed','completed','cancelled') THEN target := old.requester_id;
  ELSE RETURN new; END IF;
  title := 'Session ' || replace(new.status, '_', ' ');
  msg := 'Update on your "' || new.skill_title || '" session: status is now ' || replace(new.status, '_', ' ') || '.';
  INSERT INTO public.notifications (user_id, type, title, message, related_id)
  VALUES (target, 'session_' || new.status, title, msg, new.id);
  RETURN new;
END; $$;
DROP TRIGGER IF EXISTS trg_request_status ON public.session_requests;
CREATE TRIGGER trg_request_status AFTER UPDATE OF status ON public.session_requests
FOR EACH ROW EXECUTE FUNCTION public.notify_on_request_status();

CREATE OR REPLACE FUNCTION public.notify_on_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE recipient uuid;
BEGIN
  SELECT student_id INTO recipient FROM public.conversation_participants
  WHERE conversation_id = new.conversation_id AND student_id <> new.sender_id LIMIT 1;
  IF recipient IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, type, title, message, related_id)
    VALUES (recipient, 'new_message', 'New message', 'You received a new private message.', new.conversation_id);
  END IF;
  RETURN new;
END; $$;
DROP TRIGGER IF EXISTS trg_message_notify ON public.messages;
CREATE TRIGGER trg_message_notify AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.notify_on_message();

CREATE OR REPLACE FUNCTION public.notify_on_feedback()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (user_id, type, title, message, related_id)
  VALUES (new.receiver_id, 'new_review', 'New review', 'You received a ' || new.rating || '-star review.', new.session_id);
  RETURN new;
END; $$;
DROP TRIGGER IF EXISTS trg_feedback_notify ON public.feedback;
CREATE TRIGGER trg_feedback_notify AFTER INSERT ON public.feedback
FOR EACH ROW EXECUTE FUNCTION public.notify_on_feedback();

-- ============ ROW LEVEL SECURITY ============
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

-- profiles: public directory, self-service updates
GRANT SELECT ON public.profiles TO anon, authenticated;
GRANT UPDATE (full_name, avatar_url, university, campus, city, degree, semester, bio, learning_mode) ON public.profiles TO authenticated;
DROP POLICY IF EXISTS "Directory is publicly readable" ON public.profiles;
CREATE POLICY "Directory is publicly readable" ON public.profiles FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- skills: catalog readable by all, authed users can add via ensure_skill RPC
GRANT SELECT ON public.skills TO anon, authenticated;
DROP POLICY IF EXISTS "Skills readable by all" ON public.skills;
CREATE POLICY "Skills readable by all" ON public.skills FOR SELECT TO anon, authenticated USING (true);

-- student_skills: readable by all, owned writes
GRANT SELECT ON public.student_skills TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.student_skills TO authenticated;
DROP POLICY IF EXISTS "Student skills readable by all" ON public.student_skills;
CREATE POLICY "Student skills readable by all" ON public.student_skills FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Manage own student skills" ON public.student_skills;
CREATE POLICY "Manage own student skills" ON public.student_skills FOR INSERT TO authenticated WITH CHECK (auth.uid() = student_id);
DROP POLICY IF EXISTS "Update own student skills" ON public.student_skills;
CREATE POLICY "Update own student skills" ON public.student_skills FOR UPDATE TO authenticated USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);
DROP POLICY IF EXISTS "Delete own student skills" ON public.student_skills;
CREATE POLICY "Delete own student skills" ON public.student_skills FOR DELETE TO authenticated USING (auth.uid() = student_id);

-- availability: readable by all, owned writes
GRANT SELECT ON public.availability TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.availability TO authenticated;
DROP POLICY IF EXISTS "Availability readable by all" ON public.availability;
CREATE POLICY "Availability readable by all" ON public.availability FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Manage own availability" ON public.availability;
CREATE POLICY "Manage own availability" ON public.availability FOR INSERT TO authenticated WITH CHECK (auth.uid() = student_id);
DROP POLICY IF EXISTS "Update own availability" ON public.availability;
CREATE POLICY "Update own availability" ON public.availability FOR UPDATE TO authenticated USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);
DROP POLICY IF EXISTS "Delete own availability" ON public.availability;
CREATE POLICY "Delete own availability" ON public.availability FOR DELETE TO authenticated USING (auth.uid() = student_id);

-- session_requests: participants only
GRANT SELECT, INSERT, UPDATE ON public.session_requests TO authenticated;
DROP POLICY IF EXISTS "Participants view requests" ON public.session_requests;
CREATE POLICY "Participants view requests" ON public.session_requests FOR SELECT TO authenticated USING (auth.uid() = requester_id OR auth.uid() = receiver_id);
DROP POLICY IF EXISTS "Requester creates requests" ON public.session_requests;
CREATE POLICY "Requester creates requests" ON public.session_requests FOR INSERT TO authenticated WITH CHECK (auth.uid() = requester_id);
DROP POLICY IF EXISTS "Participants update requests" ON public.session_requests;
CREATE POLICY "Participants update requests" ON public.session_requests FOR UPDATE TO authenticated USING (auth.uid() = requester_id OR auth.uid() = receiver_id) WITH CHECK (auth.uid() = requester_id OR auth.uid() = receiver_id);

-- chat: participants only
GRANT SELECT ON public.conversations TO authenticated;
DROP POLICY IF EXISTS "Participants view conversations" ON public.conversations;
CREATE POLICY "Participants view conversations" ON public.conversations FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.conversation_participants p WHERE p.conversation_id = id AND p.student_id = auth.uid()));

GRANT SELECT ON public.conversation_participants TO authenticated;
DROP POLICY IF EXISTS "Participants view participants" ON public.conversation_participants;
CREATE POLICY "Participants view participants" ON public.conversation_participants FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.conversation_participants p WHERE p.conversation_id = conversation_id AND p.student_id = auth.uid()));

GRANT SELECT, INSERT ON public.messages TO authenticated;
GRANT UPDATE (read_at) ON public.messages TO authenticated;
DROP POLICY IF EXISTS "Participants view messages" ON public.messages;
CREATE POLICY "Participants view messages" ON public.messages FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.conversation_participants p WHERE p.conversation_id = conversation_id AND p.student_id = auth.uid()));
DROP POLICY IF EXISTS "Participants send messages" ON public.messages;
CREATE POLICY "Participants send messages" ON public.messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = sender_id AND EXISTS (SELECT 1 FROM public.conversation_participants p WHERE p.conversation_id = conversation_id AND p.student_id = auth.uid()));
DROP POLICY IF EXISTS "Participants mark read" ON public.messages;
CREATE POLICY "Participants mark read" ON public.messages FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.conversation_participants p WHERE p.conversation_id = conversation_id AND p.student_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.conversation_participants p WHERE p.conversation_id = conversation_id AND p.student_id = auth.uid()));

-- feedback: participants create, platform can read ratings
GRANT SELECT, INSERT ON public.feedback TO authenticated;
DROP POLICY IF EXISTS "Authenticated view feedback" ON public.feedback;
CREATE POLICY "Authenticated view feedback" ON public.feedback FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Reviewer creates feedback" ON public.feedback;
CREATE POLICY "Reviewer creates feedback" ON public.feedback FOR INSERT TO authenticated WITH CHECK (auth.uid() = reviewer_id AND auth.uid() <> receiver_id);

-- notifications: own only; created by triggers
GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
DROP POLICY IF EXISTS "View own notifications" ON public.notifications;
CREATE POLICY "View own notifications" ON public.notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Update own notifications" ON public.notifications;
CREATE POLICY "Update own notifications" ON public.notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Delete own notifications" ON public.notifications;
CREATE POLICY "Delete own notifications" ON public.notifications FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- contact messages: insert only, never readable by clients
GRANT INSERT ON public.contact_messages TO anon, authenticated;
DROP POLICY IF EXISTS "Anyone can submit contact form" ON public.contact_messages;
CREATE POLICY "Anyone can submit contact form" ON public.contact_messages FOR INSERT TO anon, authenticated WITH CHECK (true);

-- blog posts: public reads published; authors/admins manage
GRANT SELECT ON public.blog_posts TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.blog_posts TO authenticated;
DROP POLICY IF EXISTS "Published posts readable by all" ON public.blog_posts;
CREATE POLICY "Published posts readable by all" ON public.blog_posts FOR SELECT TO anon, authenticated USING (status = 'published' OR author_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "Authors create posts" ON public.blog_posts;
CREATE POLICY "Authors create posts" ON public.blog_posts FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid());
DROP POLICY IF EXISTS "Authors or admins update posts" ON public.blog_posts;
CREATE POLICY "Authors or admins update posts" ON public.blog_posts FOR UPDATE TO authenticated USING (author_id = auth.uid() OR public.is_admin()) WITH CHECK (author_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "Authors or admins delete posts" ON public.blog_posts;
CREATE POLICY "Authors or admins delete posts" ON public.blog_posts FOR DELETE TO authenticated USING (author_id = auth.uid() OR public.is_admin());

-- RPC grants
REVOKE EXECUTE ON FUNCTION public.ensure_skill(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_skill(text, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.start_conversation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_conversation(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ============ REALTIME ============
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.session_requests;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.conversation_participants;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============ AVATAR STORAGE ============
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT (id) DO NOTHING;
DROP POLICY IF EXISTS "Public read avatars" ON storage.objects;
CREATE POLICY "Public read avatars" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'avatars');
DROP POLICY IF EXISTS "Users upload own avatar" ON storage.objects;
CREATE POLICY "Users upload own avatar" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "Users update own avatar" ON storage.objects;
CREATE POLICY "Users update own avatar" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ============ SAMPLE BLOG CONTENT (clearly sample) ============
INSERT INTO public.blog_posts (title, slug, excerpt, content, category, status, published_at) VALUES
('Getting Started with Peer Learning', 'getting-started-with-peer-learning', 'Sample article: how to make your first skill exchange a success on SkillBridge.', E'Sample article.\n\nPeer learning works because teaching is the fastest way to master a skill. Start by listing one skill you know well, browse students who want to learn it, and propose a short 45-minute first session.\n\nTips:\n1. Keep the first session small and focused.\n2. Agree on the mode: online or in person.\n3. Leave feedback afterwards to build your reputation.', 'Learning Tips', 'published', now() - interval '3 days'),
('How Online Sessions Work', 'how-online-sessions-work', 'Sample article: arranging virtual sessions with meeting links on SkillBridge.', E'Sample article.\n\nOnline sessions let you learn from any campus. When you request a session, choose the online mode. Once both students confirm, either side can attach a Google Meet or Zoom link to the confirmed session.\n\nRemember: SkillBridge organizes the booking and chat; the video call itself happens on your preferred platform.', 'Productivity', 'published', now() - interval '2 days'),
('Finding In-Person Learning Partners in Your City', 'finding-in-person-partners', 'Sample article: using city, university and campus filters to meet students near you.', E'Sample article.\n\nUse the city and campus filters on the Explore Students page to find learners near you. For in-person sessions, suggest a public meeting spot on campus such as the library or a study room, and never share private home addresses.', 'Student Life', 'published', now() - interval '1 day')
ON CONFLICT (slug) DO NOTHING;
