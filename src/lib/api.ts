import { supabase } from '@/lib/supabase';
import type {
  Availability,
  BlogPost,
  Conversation,
  Feedback,
  Message,
  Notification,
  Profile,
  SessionRequest,
  Skill,
  StudentSkill,
} from '@/types/db';

export interface ExploreFilters {
  query?: string;
  category?: string;
  university?: string;
  campus?: string;
  city?: string;
  proficiency?: string;
  onlineOnly?: boolean;
  inPersonOnly?: boolean;
}

export async function fetchProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase.from('profiles').select('*').order('full_name');
  if (error) throw error;
  return data ?? [];
}

export async function fetchProfile(id: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateProfile(id: string, updates: Partial<Profile>) {
  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: updates.full_name,
      avatar_url: updates.avatar_url,
      university: updates.university,
      campus: updates.campus,
      city: updates.city,
      degree: updates.degree,
      semester: updates.semester,
      bio: updates.bio,
      learning_mode: updates.learning_mode,
    })
    .eq('id', id);
  if (error) throw error;
}

export async function fetchStudentSkills(studentId?: string): Promise<StudentSkill[]> {
  let query = supabase.from('student_skills').select('*, skill:skills(*), student:profiles!student_skills_student_id_fkey(id, full_name, avatar_url, university, campus, city, learning_mode)');
  if (studentId) query = query.eq('student_id', studentId);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as StudentSkill[];
}

export async function addStudentSkill(input: {
  student_id: string;
  skill_name: string;
  category: string;
  skill_type: 'teach' | 'learn';
  proficiency: string;
  description: string;
  experience: string;
}) {
  const { data: skillId, error: rpcError } = await supabase.rpc('ensure_skill', {
    p_name: input.skill_name,
    p_category: input.category,
  });
  if (rpcError) throw rpcError;
  const { error } = await supabase.from('student_skills').upsert(
    {
      student_id: input.student_id,
      skill_id: skillId,
      skill_type: input.skill_type,
      proficiency: input.proficiency,
      description: input.description,
      experience: input.experience,
    },
    { onConflict: 'student_id,skill_id,skill_type' },
  );
  if (error) throw error;
}

export async function deleteStudentSkill(id: string) {
  const { error } = await supabase.from('student_skills').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchSkills(): Promise<Skill[]> {
  const { data, error } = await supabase.from('skills').select('*').order('name');
  if (error) throw error;
  return data ?? [];
}

export async function fetchAvailability(studentId: string): Promise<Availability[]> {
  const { data, error } = await supabase.from('availability').select('*').eq('student_id', studentId).order('available_day');
  if (error) throw error;
  return data ?? [];
}

export async function setAvailability(studentId: string, slots: Array<Omit<Availability, 'id' | 'student_id'>>) {
  const { error: del } = await supabase.from('availability').delete().eq('student_id', studentId);
  if (del) throw del;
  if (slots.length > 0) {
    const { error } = await supabase.from('availability').insert(slots.map((s) => ({ ...s, student_id: studentId })));
    if (error) throw error;
  }
}

export async function fetchSessionRequests(userId: string): Promise<SessionRequest[]> {
  const { data, error } = await supabase
    .from('session_requests')
    .select('*, requester:profiles!session_requests_requester_id_fkey(*), receiver:profiles!session_requests_receiver_id_fkey(*)')
    .or('requester_id.eq.' + userId + ',receiver_id.eq.' + userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as SessionRequest[];
}

export async function fetchConfirmedSessions(userId: string): Promise<SessionRequest[]> {
  const { data, error } = await supabase
    .from('session_requests')
    .select('*, requester:profiles!session_requests_requester_id_fkey(*), receiver:profiles!session_requests_receiver_id_fkey(*)')
    .or('requester_id.eq.' + userId + ',receiver_id.eq.' + userId)
    .in('status', ['confirmed', 'accepted', 'pending'])
    .order('proposed_date');
  if (error) throw error;
  return (data ?? []) as SessionRequest[];
}

export async function createSessionRequest(input: {
  requester_id: string;
  receiver_id: string;
  skill_id: string | null;
  skill_title: string;
  session_mode: 'online' | 'in_person';
  proposed_date: string;
  proposed_start_time: string;
  proposed_end_time: string | null;
  message: string;
  meeting_location?: string;
}) {
  const { data, error } = await supabase.from('session_requests').insert(input).select().maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateSessionRequest(
  id: string,
  updates: Partial<Pick<SessionRequest, 'status' | 'meeting_link' | 'meeting_location' | 'alternative_date' | 'alternative_start_time' | 'alternative_end_time' | 'proposed_date' | 'proposed_start_time' | 'proposed_end_time'>>,
) {
  const { error } = await supabase.from('session_requests').update(updates).eq('id', id);
  if (error) throw error;
}

export async function ensureSessionMeetingLink(sessionId: string): Promise<string> {
  const { data, error } = await supabase.rpc('ensure_session_meeting_link', { p_session_id: sessionId });
  if (error) throw error;
  return data as string;
}


export async function fetchFeedbackFor(receiverId: string): Promise<Feedback[]> {
  const { data, error } = await supabase
    .from('feedback')
    .select('*, reviewer:profiles!feedback_reviewer_id_fkey(*)')
    .eq('receiver_id', receiverId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Feedback[];
}

export async function fetchMyFeedback(reviewerId: string): Promise<Feedback[]> {
  const { data, error } = await supabase
    .from('feedback')
    .select('*, receiver:profiles!feedback_receiver_id_fkey(*)')
    .eq('reviewer_id', reviewerId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Feedback[];
}

export async function submitFeedback(input: { session_id: string; reviewer_id: string; receiver_id: string; rating: number; review: string }) {
  const { error } = await supabase.from('feedback').insert(input);
  if (error) throw error;
}

export async function fetchNotifications(userId: string): Promise<Notification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw error;
  return data ?? [];
}

export async function markNotificationRead(id: string) {
  const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  if (error) throw error;
}

export async function markAllNotificationsRead(userId: string) {
  const { error } = await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId).eq('is_read', false);
  if (error) throw error;
}

export async function fetchConversations(userId: string): Promise<Conversation[]> {
  const { data, error } = await supabase
    .from('conversation_participants')
    .select('conversation:conversations!inner(id, created_at, messages(content, created_at, read_at, sender_id))')
    .eq('student_id', userId);
  if (error) throw error;
  const rows = (data ?? []) as unknown as Array<{ conversation: Conversation }>;
  const seen = new Map<string, Conversation>();
  for (const row of rows) {
    const conv = row.conversation;
    if (conv && !seen.has(conv.id)) seen.set(conv.id, { ...conv, messages: conv.messages ?? [] });
  }
  return Array.from(seen.values());
}

export async function fetchMessages(conversationId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function sendMessage(conversationId: string, senderId: string, content: string) {
  const { error } = await supabase.from('messages').insert({ conversation_id: conversationId, sender_id: senderId, content });
  if (error) throw error;
}

export async function startConversation(otherStudentId: string): Promise<string> {
  const { data, error } = await supabase.rpc('start_conversation', { other_student: otherStudentId });
  if (error) throw error;
  return data as string;
}

export async function fetchContactUniversities(): Promise<string[]> {
  const { data, error } = await supabase.from('profiles').select('university').neq('university', '');
  if (error) throw error;
  return Array.from(new Set((data ?? []).map((r) => r.university))).sort();
}

export async function fetchBlogPosts(): Promise<BlogPost[]> {
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*, author:profiles!blog_posts_author_id_fkey(*)')
    .eq('status', 'published')
    .order('published_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as BlogPost[];
}

export async function fetchBlogPost(slug: string): Promise<BlogPost | null> {
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*, author:profiles!blog_posts_author_id_fkey(*)')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (error) throw error;
  return data as BlogPost | null;
}

export async function submitContactMessage(input: { name: string; email: string; subject: string; message: string }) {
  const { error } = await supabase.from('contact_messages').insert(input);
  if (error) throw error;
}

export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop() ?? 'jpg';
  const path = userId + '/avatar.' + ext;
  const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return data.publicUrl + '?t=' + Date.now();
}
