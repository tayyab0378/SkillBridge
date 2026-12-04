import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  GraduationCap,
  Star,
  Plus,
  Compass,
  MessageCircle,
  ClipboardList,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAppData } from '@/context/AppDataContext';
import StudentCard from '@/components/StudentCard';
import Avatar from '@/components/Avatar';
import Alert from '@/components/Alert';
import EmptyState from '@/components/EmptyState';
import Spinner from '@/components/Spinner';
import { fetchConfirmedSessions, fetchFeedbackFor, fetchNotifications, fetchProfiles, fetchStudentSkills, startConversation } from '@/lib/api';
import type { Feedback, Notification, Profile, SessionRequest, StudentSkill } from '@/types/db';

function completion(p: Profile, skillCount: number, bio: boolean): number {
  const checks = [
    Boolean(p.full_name),
    Boolean(p.university),
    Boolean(p.campus),
    Boolean(p.city),
    Boolean(p.degree),
    Boolean(bio),
    skillCount > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export default function Dashboard() {
  const { profile } = useAuth();
  const { unreadMessages } = useAppData();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [teachSkills, setTeachSkills] = useState<StudentSkill[]>([]);
  const [learnSkills, setLearnSkills] = useState<StudentSkill[]>([]);
  const [sessions, setSessions] = useState<SessionRequest[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [allSkills, setAllSkills] = useState<StudentSkill[]>([]);
  const [students, setStudents] = useState<Profile[]>([]);
  const [recentNotifs, setRecentNotifs] = useState<Notification[]>([]);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      const results = await Promise.allSettled([
        fetchStudentSkills(profile.id),
        fetchStudentSkills(),
        fetchProfiles(),
        fetchConfirmedSessions(profile.id),
        fetchFeedbackFor(profile.id),
        fetchNotifications(profile.id),
      ]);
      const failed = results
        .map((r) => (r.status === 'rejected' ? r.reason : null))
        .filter((r): r is unknown => r !== null);
      if (failed.length > 0) {
        setError(
          failed
            .map((r) => (r instanceof Error ? r.message : 'Unknown database error'))
            .join(' · '),
        );
      }
      const [mine, allSs, allStudents, sess, fb, notifs] = results.map((r) =>
        r.status === 'fulfilled' ? r.value : [],
      );
      setTeachSkills((mine as StudentSkill[]).filter((s) => s.skill_type === 'teach'));
      setLearnSkills((mine as StudentSkill[]).filter((s) => s.skill_type === 'learn'));
      setAllSkills(allSs as StudentSkill[]);
      setStudents((allStudents as Profile[]).filter((s) => s.id !== profile.id));
      setSessions(sess as SessionRequest[]);
      setFeedback(fb as Feedback[]);
      setRecentNotifs((notifs as Notification[]).slice(0, 4));
      setLoading(false);
    })();
  }, [profile]);

  if (!profile) return null;
  if (loading) return <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>;

  const now = new Date();
  const upcoming = sessions
    .filter((s) => ['pending', 'accepted', 'confirmed'].includes(s.status))
    .filter((s) => new Date(s.proposed_date + 'T' + s.proposed_start_time) >= now)
    .slice(0, 4);
  const pendingCount = sessions.filter((s) => s.status === 'pending' && s.receiver_id === profile.id).length;
  const avgRating = feedback.length > 0 ? feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length : null;
  const completionPct = completion(profile, teachSkills.length + learnSkills.length, Boolean(profile.bio));

  const suggested = students
    .map((student) => {
      const theyTeach = allSkills.filter((k) => k.student_id === student.id && k.skill_type === 'teach');
      const iWant = new Set(learnSkills.map((k) => k.skill_id));
      return { student, matches: theyTeach.filter((k) => iWant.has(k.skill_id)).length };
    })
    .filter((x) => x.matches > 0)
    .sort((a, b) => b.matches - a.matches)
    .slice(0, 3)
    .map((x) => x.student);

  const suggestedFinal = suggested.length > 0 ? suggested : students.slice(0, 3);

  const handleMessageSuggested = async (studentId: string) => {
    try {
      await startConversation(studentId);
      navigate('/chat', { state: { conversationWith: studentId } });
    } catch {
      navigate('/chat');
    }
  };

  const stats = [
    { label: 'Skills I Teach', value: teachSkills.length, icon: BookOpen, to: '/my-skills' },
    { label: 'Want to Learn', value: learnSkills.length, icon: GraduationCap, to: '/my-skills' },
    { label: 'Pending Requests', value: pendingCount, icon: ClipboardList, to: '/sessions' },
    { label: 'Avg. Rating', value: avgRating !== null ? avgRating.toFixed(1) : 'New', icon: Star, to: '/feedback' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-semibold text-charcoal [overflow-wrap:anywhere] sm:text-3xl">
        Welcome back, {profile.full_name.split(' ')[0]}
      </h1>
      <p className="mt-1.5 text-charcoal-soft">Here's what's happening with your skill exchange.</p>

      {error && <div className="mt-6"><Alert kind="error">{error}</Alert></div>}

      {completionPct < 100 && (
        <div className="card mt-6 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-charcoal">Profile {completionPct}% complete</p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-sage-light">
              <div className="h-full rounded-full bg-forest transition-all" style={{ width: completionPct + '%' }} />
            </div>
            <p className="mt-1.5 text-xs text-charcoal-soft">Add your {profile.bio ? 'skills' : 'bio and skills'} so other students can find you.</p>
          </div>
          <Link to="/profile" className="btn-secondary shrink-0">Complete Profile</Link>
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, to }) => (
          <Link key={label} to={to} className="card min-w-0 p-5 transition-all duration-200 hover:shadow-cardHover">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-semibold uppercase tracking-wide text-charcoal-muted">{label}</span>
              <Icon className="h-4 w-4 shrink-0 text-mint" />
            </div>
            <p className="mt-3 text-3xl font-bold text-forest">{value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/my-skills" className="card group flex min-w-0 items-center gap-4 p-5 transition-all duration-200 hover:shadow-cardHover">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest"><Plus className="h-5 w-5 text-white" /></span>
          <div className="min-w-0"><p className="truncate font-semibold text-charcoal">Add a Skill</p><p className="truncate text-sm text-charcoal-soft">Teach or learn</p></div>
          <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-charcoal-muted transition-transform group-hover:translate-x-1" />
        </Link>
        <Link to="/explore-students" className="card group flex min-w-0 items-center gap-4 p-5 transition-all duration-200 hover:shadow-cardHover">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest"><Compass className="h-5 w-5 text-white" /></span>
          <div className="min-w-0"><p className="truncate font-semibold text-charcoal">Explore Students</p><p className="truncate text-sm text-charcoal-soft">Find partners</p></div>
          <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-charcoal-muted transition-transform group-hover:translate-x-1" />
        </Link>
        <Link to="/chat" className="card group flex min-w-0 items-center gap-4 p-5 transition-all duration-200 hover:shadow-cardHover">
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest">
            <MessageCircle className="h-5 w-5 text-white" />
            {unreadMessages > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold text-white">{unreadMessages}</span>}
          </span>
          <div className="min-w-0"><p className="truncate font-semibold text-charcoal">Chat</p><p className="truncate text-sm text-charcoal-soft">Messages</p></div>
          <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-charcoal-muted transition-transform group-hover:translate-x-1" />
        </Link>
        <Link to="/assistant" className="card group flex min-w-0 items-center gap-4 p-5 transition-all duration-200 hover:shadow-cardHover">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest"><CheckCircle2 className="h-5 w-5 text-white" /></span>
          <div className="min-w-0"><p className="truncate font-semibold text-charcoal">AI Assistant</p><p className="truncate text-sm text-charcoal-soft">Get guidance</p></div>
          <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-charcoal-muted transition-transform group-hover:translate-x-1" />
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:gap-6 lg:grid-cols-2 lg:gap-8">
        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-charcoal">Suggested Learning Partners</h2>
            <Link to="/explore-students" className="text-sm font-semibold text-forest hover:underline">See all</Link>
          </div>
          <div className="mt-4 grid gap-4">
            {suggestedFinal.map((student) => {
              const teach = allSkills.filter((s) => s.student_id === student.id && s.skill_type === 'teach');
              const learn = allSkills.filter((s) => s.student_id === student.id && s.skill_type === 'learn');
              return (
                <StudentCard
                  key={student.id}
                  student={student}
                  teachSkills={teach}
                  learnSkills={learn}
                  onMessage={() => handleMessageSuggested(student.id)}
                />
              );
            })}
            {suggestedFinal.length === 0 && <EmptyState icon={Compass} title="No learning partners yet" description="Invite your classmates or add skills to get suggestions." />}
          </div>
        </section>

        <section className="space-y-8">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-charcoal">Upcoming Sessions</h2>
              <Link to="/sessions" className="text-sm font-semibold text-forest hover:underline">Manage</Link>
            </div>
            <div className="card mt-4 divide-y divide-line">
              {upcoming.length === 0 && <p className="p-4 text-sm text-charcoal-soft">No upcoming sessions yet.</p>}
              {upcoming.map((s) => {
                const otherP = s.requester_id === profile.id ? s.receiver : s.requester;
                return (
                  <div key={s.id} className="flex min-w-0 items-center gap-3 p-4">
                    <Avatar name={otherP?.full_name ?? '?'} url={otherP?.avatar_url} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-charcoal">{s.skill_title}</p>
                      <p className="truncate text-xs text-charcoal-soft">
                        {new Date(s.proposed_date + 'T' + s.proposed_start_time).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} · {otherP?.full_name.split(' ')[0]}
                      </p>
                    </div>
                    <span className={'badge shrink-0 ' + (s.status === 'confirmed' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning')}>{s.status}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-charcoal">Recent Notifications</h2>
              <Link to="/notifications" className="text-sm font-semibold text-forest hover:underline">View all</Link>
            </div>
            <div className="card mt-4 divide-y divide-line">
              {recentNotifs.length === 0 && <p className="p-4 text-sm text-charcoal-soft">No notifications yet.</p>}
              {recentNotifs.map((n) => (
                <div key={n.id} className="flex min-w-0 items-start gap-3 p-4">
                  <span className={'mt-1.5 h-2 w-2 shrink-0 rounded-full ' + (n.is_read ? 'bg-line' : 'bg-forest')} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-charcoal">{n.title}</p>
                    <p className="truncate text-xs text-charcoal-soft">{n.message}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
