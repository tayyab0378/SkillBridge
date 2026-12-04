export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  university: string;
  campus: string;
  city: string;
  degree: string;
  semester: number;
  bio: string;
  learning_mode: 'online' | 'in_person' | 'both';
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  description: string;
  created_at: string;
}

export interface StudentSkill {
  id: string;
  student_id: string;
  skill_id: string;
  skill_type: 'teach' | 'learn';
  proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  description: string;
  experience: string;
  skill?: Skill;
  student?: Profile;
}

export interface Availability {
  id: string;
  student_id: string;
  available_day: string;
  start_time: string;
  end_time: string;
  timezone: string;
}

export type SessionStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'alternative_proposed'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export interface SessionRequest {
  id: string;
  requester_id: string;
  receiver_id: string;
  skill_id: string | null;
  skill_title: string;
  session_mode: 'online' | 'in_person';
  proposed_date: string;
  proposed_start_time: string;
  proposed_end_time: string | null;
  meeting_link: string;
  meeting_location: string;
  alternative_date: string | null;
  alternative_start_time: string | null;
  alternative_end_time: string | null;
  message: string;
  status: SessionStatus;
  created_at: string;
  updated_at: string;
  requester?: Profile;
  receiver?: Profile;
}

export interface Conversation {
  id: string;
  created_at: string;
  participants?: ConversationParticipant[];
  messages?: Message[];
}

export interface ConversationParticipant {
  id: string;
  conversation_id: string;
  student_id: string;
  student?: Profile;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  read_at: string | null;
}

export interface Feedback {
  id: string;
  session_id: string;
  reviewer_id: string;
  receiver_id: string;
  rating: number;
  review: string;
  created_at: string;
  reviewer?: Profile;
  receiver?: Profile;
  session?: SessionRequest;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  related_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image: string | null;
  category: string;
  author_id: string | null;
  status: 'draft' | 'published';
  published_at: string | null;
  created_at: string;
  updated_at: string;
  author?: Profile;
}

export function blogReadingTime(text: string): string {
  return Math.max(1, Math.ceil(text.split(/\s+/).filter(Boolean).length / 200)) + ' min read';
}

export const SKILL_CATEGORIES = [
  'Programming',
  'Web Development',
  'Mobile App Development',
  'Artificial Intelligence',
  'Data Science',
  'Graphic Design',
  'UI/UX Design',
  'Video Editing',
  'Digital Marketing',
  'Communication',
  'English Language',
  'Mathematics',
  'Business',
  'Other',
] as const;

export const PROFICIENCY_LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'] as const;

export const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
