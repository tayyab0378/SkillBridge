import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { ArrowLeft, MessageSquare, CalendarPlus, MapPin } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import Modal from '@/components/Modal';
import Avatar from '@/components/Avatar';
import StarRating from '@/components/StarRating';
import Spinner from '@/components/Spinner';
import EmptyState from '@/components/EmptyState';
import { createSessionRequest, fetchFeedbackFor, fetchProfile, fetchStudentSkills, startConversation } from '@/lib/api';
import type { Feedback, Profile, StudentSkill } from '@/types/db';

interface RequestForm {
  skillId: string;
  mode: 'online' | 'in_person';
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  message: string;
}

export default function StudentProfile() {
  const { studentId } = useParams<{ studentId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { profile: me } = useAuth();
  const toast = useToast();
  const { register, handleSubmit, watch, reset, setValue, formState: { errors } } = useForm<RequestForm>({
    defaultValues: { skillId: '', mode: 'online', date: '', startTime: '', endTime: '', location: '', message: '' },
  });
  const [student, setStudent] = useState<Profile | null>(null);
  const [teachSkills, setTeachSkills] = useState<StudentSkill[]>([]);
  const [learnSkills, setLearnSkills] = useState<StudentSkill[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(searchParams.get('request') === '1');
  const [busy, setBusy] = useState(false);
  const preselectSkill = searchParams.get('skill') ?? '';

  const mode = watch('mode');

  useEffect(() => {
    if (preselectSkill) {
      setValue('skillId', preselectSkill);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectSkill, teachSkills.length]);

  useEffect(() => {
    (async () => {
      try {
        if (!studentId) return;
        const [s, ss, fb] = await Promise.all([fetchProfile(studentId), fetchStudentSkills(studentId), fetchFeedbackFor(studentId)]);
        setStudent(s);
        setTeachSkills(ss.filter((x) => x.skill_type === 'teach'));
        setLearnSkills(ss.filter((x) => x.skill_type === 'learn'));
        setFeedback(fb);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load this profile.');
      } finally {
        setLoading(false);
      }
    })();
  }, [studentId]);

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>;
  }

  if (error || !student) {
    return <EmptyState icon={ArrowLeft} title={error || 'Student not found.'} description="This profile may have been removed." />;
  }

  const avgRating = feedback.length > 0 ? feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length : null;

  const handleMessage = async () => {
    if (!student) return;
    try {
      await startConversation(student.id);
      navigate('/chat', { state: { conversationWith: student.id } });
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not open chat.');
    }
  };

  const onSubmit: SubmitHandler<RequestForm> = async (data) => {
    if (!me || !student) return;
    setBusy(true);
    try {
      const skill = teachSkills.find((s) => s.skill_id === data.skillId);
      await createSessionRequest({
        requester_id: me.id,
        receiver_id: student.id,
        skill_id: data.skillId || null,
        skill_title: skill?.skill?.name ?? 'General session',
        session_mode: data.mode,
        proposed_date: data.date,
        proposed_start_time: data.startTime,
        proposed_end_time: data.endTime || null,
        message: data.message,
        meeting_location: data.mode === 'in_person' ? data.location : '',
      });
      toast('success', 'Session request sent to ' + student.full_name.split(' ')[0] + '.');
      setModalOpen(false);
      reset({ skillId: '', mode: 'online', date: '', startTime: '', endTime: '', location: '', message: '' });
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not send the request.');
    } finally {
      setBusy(false);
    }
  };

  const isSelf = me?.id === student.id;

  return (
    <div>
      <button onClick={() => navigate(-1)} className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-charcoal-soft transition-colors hover:text-charcoal">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="card p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center">
          <Avatar name={student.full_name} url={student.avatar_url} size="xl" className="!h-20 !w-20 md:!h-24 md:!w-24" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold text-charcoal [overflow-wrap:anywhere] sm:text-3xl">{student.full_name}</h1>
            <p className="mt-1 text-charcoal-soft">{student.degree || 'Student'}{student.university ? ' · ' + student.university : ''}</p>
            {(student.city || student.campus) && (
              <p className="mt-0.5 flex flex-wrap items-center gap-1 text-sm text-charcoal-soft">
                <MapPin className="h-3.5 w-3.5 shrink-0" /> {[student.campus, student.city].filter(Boolean).join(', ')}
              </p>
            )}
            {avgRating !== null && (
              <div className="mt-2 flex items-center gap-2">
                <StarRating value={Math.round(avgRating)} size="sm" />
                <span className="text-sm font-semibold text-charcoal">{avgRating.toFixed(1)}</span>
                <span className="text-sm text-charcoal-muted">({feedback.length} review{feedback.length !== 1 ? 's' : ''})</span>
              </div>
            )}
          </div>
          {!isSelf && (
            <div className="flex shrink-0 flex-wrap gap-2">
              <button className="btn-secondary" onClick={handleMessage}>
                <MessageSquare className="h-4 w-4" /> Message
              </button>
              <button className="btn-primary" onClick={() => setModalOpen(true)}>
                <CalendarPlus className="h-4 w-4" /> Request Session
              </button>
            </div>
          )}
        </div>

        <div className="mt-8">
          <h2 className="text-base font-semibold text-charcoal">About</h2>
          <p className="mt-2 leading-relaxed text-charcoal-soft">{student.bio || 'This student has not written a bio yet.'}</p>
        </div>

        <div className="mt-8 grid gap-8 sm:grid-cols-2">
          <div>
            <h2 className="text-base font-semibold text-charcoal">Skills Offered</h2>
            <div className="mt-3 flex flex-col gap-3">
              {teachSkills.length === 0 && <p className="text-sm text-charcoal-soft">No teaching skills listed.</p>}
              {teachSkills.map((ss) => (
                <div key={ss.id} className="min-w-0 rounded-xl border border-line bg-ivory p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 font-semibold text-charcoal [overflow-wrap:anywhere]">{ss.skill?.name}</p>
                    <span className="badge shrink-0 bg-sage-light text-forest">{ss.skill?.category}</span>
                  </div>
                  {ss.description && <p className="mt-1 text-sm text-charcoal-soft">{ss.description}</p>}
                  <span className="badge mt-2 bg-ivory text-charcoal-soft capitalize">{ss.proficiency}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-base font-semibold text-charcoal">Wants to Learn</h2>
            <div className="mt-3 flex flex-col gap-3">
              {learnSkills.length === 0 && <p className="text-sm text-charcoal-soft">No learning interests listed.</p>}
              {learnSkills.map((ss) => (
                <div key={ss.id} className="min-w-0 rounded-xl border border-line bg-ivory p-4">
                  <p className="font-semibold text-charcoal [overflow-wrap:anywhere]">{ss.skill?.name}</p>
                  <span className="badge mt-2 bg-sage-light text-forest">{ss.skill?.category}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {feedback.length > 0 && (
          <div className="mt-8 border-t border-line pt-6">
            <h2 className="text-base font-semibold text-charcoal">Reviews</h2>
            <div className="mt-3 grid gap-3">
              {feedback.slice(0, 5).map((fb) => (
                <div key={fb.id} className="rounded-xl bg-ivory p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-charcoal">
                      <Avatar name={fb.reviewer?.full_name ?? '?'} url={fb.reviewer?.avatar_url} size="sm" />
                      <span className="truncate">{fb.reviewer?.full_name}</span>
                    </span>
                    <StarRating value={fb.rating} size="sm" />
                  </div>
                  {fb.review && <p className="mt-2 text-sm text-charcoal-soft">"{fb.review}"</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={'Request a session with ' + student.full_name.split(' ')[0]}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="mb-4">
            <label htmlFor="skillId" className="label">Skill to learn</label>
            <select id="skillId" className="input-field" {...register('skillId', { required: 'Please choose a skill.' })}>
              <option value="">Choose a skill...</option>
              {teachSkills.map((ss) => (
                <option key={ss.skill_id} value={ss.skill_id}>{ss.skill?.name}</option>
              ))}
            </select>
            {errors.skillId && <p className="mt-1.5 text-xs font-medium text-error">{errors.skillId.message}</p>}
          </div>
          <div className="mb-4">
            <span className="label">Session mode</span>
            <div className="flex gap-3">
              <label className="btn-secondary flex-1 cursor-pointer !py-2 text-sm has-[:checked]:border-forest has-[:checked]:bg-sage-light has-[:checked]:text-forest">
                <input type="radio" value="online" {...register('mode')} className="sr-only" />
                Online
              </label>
              <label className="btn-secondary flex-1 cursor-pointer !py-2 text-sm has-[:checked]:border-forest has-[:checked]:bg-sage-light has-[:checked]:text-forest">
                <input type="radio" value="in_person" {...register('mode')} className="sr-only" />
                In person
              </label>
            </div>
          </div>
          {mode === 'in_person' && (
            <div className="mb-4">
              <label htmlFor="location" className="label">Suggested meeting location</label>
              <input id="location" className="input-field" placeholder="e.g. Main library, campus cafe" {...register('location', { required: 'Please suggest a public meeting location.' })} />
              {errors.location && <p className="mt-1.5 text-xs font-medium text-error">{errors.location.message}</p>}
              <p className="mt-1.5 text-xs text-charcoal-muted">Suggest a public place. Never share private home addresses.</p>
            </div>
          )}
          <div className="mb-4 grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label htmlFor="date" className="label">Date</label>
              <input id="date" type="date" className="input-field" {...register('date', { required: 'Please choose a date.' })} />
              {errors.date && <p className="mt-1.5 text-xs font-medium text-error">{errors.date.message}</p>}
            </div>
            <div>
              <label htmlFor="startTime" className="label">Start</label>
              <input id="startTime" type="time" className="input-field" {...register('startTime', { required: 'Required' })} />
              {errors.startTime && <p className="mt-1.5 text-xs font-medium text-error">{errors.startTime.message}</p>}
            </div>
            <div>
              <label htmlFor="endTime" className="label">End</label>
              <input id="endTime" type="time" className="input-field" {...register('endTime')} />
            </div>
          </div>
          <div className="mb-6">
            <label htmlFor="message" className="label">Message (optional)</label>
            <textarea id="message" rows={3} className="input-field resize-none" placeholder="Introduce yourself and what you'd like to focus on..." {...register('message')} />
          </div>
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? <Spinner className="h-4 w-4 border-white/40 border-t-white" /> : 'Send Request'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
