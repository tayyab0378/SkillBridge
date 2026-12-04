import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Pencil, Upload, CalendarClock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import Alert from '@/components/Alert';
import Avatar from '@/components/Avatar';
import Spinner from '@/components/Spinner';
import StarRating from '@/components/StarRating';
import { fetchAvailability, fetchFeedbackFor, fetchStudentSkills, setAvailability, updateProfile, uploadAvatar } from '@/lib/api';
import type { Availability, Feedback, StudentSkill } from '@/types/db';
import { WEEK_DAYS } from '@/types/db';

interface ProfileForm {
  full_name: string;
  university: string;
  campus: string;
  city: string;
  degree: string;
  semester: string;
  bio: string;
  learning_mode: 'online' | 'in_person' | 'both';
}

export default function MyProfile() {
  const { profile, refreshProfile } = useAuth();
  const toast = useToast();
  const { register, handleSubmit, formState: { errors } } = useForm<ProfileForm>();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [teachSkills, setTeachSkills] = useState<StudentSkill[]>([]);
  const [learnSkills, setLearnSkills] = useState<StudentSkill[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [slots, setSlots] = useState<Availability[]>([]);
  const [email, setEmail] = useState('');
  const [newSlot, setNewSlot] = useState({ day: 'Monday', start: '16:00', end: '18:00' });
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ''));
  }, []);

  const loadSkills = async () => {
    if (!profile) return;
    const [mine, fb, avail] = await Promise.all([
      fetchStudentSkills(profile.id),
      fetchFeedbackFor(profile.id),
      fetchAvailability(profile.id),
    ]);
    setTeachSkills(mine.filter((s) => s.skill_type === 'teach'));
    setLearnSkills(mine.filter((s) => s.skill_type === 'learn'));
    setFeedback(fb);
    setSlots(avail);
  };

  useEffect(() => {
    loadSkills();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  if (!profile) return null;

  const avgRating = feedback.length > 0 ? feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length : null;

  const defaults = {
    full_name: profile.full_name,
    university: profile.university,
    campus: profile.campus,
    city: profile.city,
    degree: profile.degree,
    semester: String(profile.semester),
    bio: profile.bio,
    learning_mode: profile.learning_mode,
  };

  const onSubmit: SubmitHandler<ProfileForm> = async (data) => {
    setBusy(true);
    setError('');
    try {
      await updateProfile(profile.id, {
        full_name: data.full_name.trim(),
        university: data.university.trim(),
        campus: data.campus.trim(),
        city: data.city.trim(),
        degree: data.degree.trim(),
        semester: parseInt(data.semester, 10) || 1,
        bio: data.bio.trim(),
        learning_mode: data.learning_mode,
      });
      await refreshProfile();
      setEditing(false);
      toast('success', 'Your profile has been saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile.');
    } finally {
      setBusy(false);
    }
  };

  const handleAvatar = async (file: File) => {
    setBusy(true);
    try {
      const url = await uploadAvatar(profile.id, file);
      await updateProfile(profile.id, { avatar_url: url });
      await refreshProfile();
      toast('success', 'Profile picture updated.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const addSlot = async () => {
    if (newSlot.start >= newSlot.end) {
      toast('error', 'End time must be after start time.');
      return;
    }
    try {
      await setAvailability(profile.id, [
        ...slots.map(({ available_day, start_time, end_time, timezone }) => ({ available_day, start_time, end_time, timezone })),
        { available_day: newSlot.day, start_time: newSlot.start + ':00', end_time: newSlot.end + ':00', timezone: 'UTC' },
      ]);
      await loadSkills();
      toast('success', 'Availability slot added.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not save availability.');
    }
  };

  const removeSlot = async (id: string) => {
    try {
      await setAvailability(profile.id, slots.filter((s) => s.id !== id).map(({ available_day, start_time, end_time, timezone }) => ({ available_day, start_time, end_time, timezone })));
      await loadSkills();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not remove slot.');
    }
  };

  const field = (id: keyof ProfileForm, label: string, type = 'text', span = false) => (
    <div className={span ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} type={type} className="input-field" defaultValue={defaults[id] as string} {...register(id, { required: id === 'full_name' || id === 'university' || id === 'city' ? 'This field is required.' : false })} />
      {errors[id] && <p className="mt-1.5 text-xs font-medium text-error">{errors[id]?.message as string}</p>}
    </div>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-charcoal sm:text-3xl">My Profile</h1>
        {!editing && (
          <button className="btn-secondary" onClick={() => setEditing(true)}>
            <Pencil className="h-4 w-4" /> Edit Profile
          </button>
        )}
      </div>

      <div className="mt-6">
        {error && <Alert kind="error">{error}</Alert>}

        {editing ? (
          <form onSubmit={handleSubmit(onSubmit)} className="card p-6 sm:p-8" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              {field('full_name', 'Full name', 'text', true)}
              <div className="sm:col-span-2">
                <label htmlFor="email" className="label">Email</label>
                <input id="email" className="input-field bg-ivory text-charcoal-soft" value={email} disabled />
                <p className="mt-1.5 text-xs text-charcoal-muted">Your email cannot be changed.</p>
              </div>
              {field('university', 'University')}
              {field('campus', 'Campus')}
              {field('city', 'City')}
              {field('degree', 'Degree / Program')}
              {field('semester', 'Semester', 'number')}
              <div className="sm:col-span-2">
                <label htmlFor="learning_mode" className="label">Learning preference</label>
                <select id="learning_mode" className="input-field" defaultValue={defaults.learning_mode} {...register('learning_mode')}>
                  <option value="both">Online & in person</option>
                  <option value="online">Online only</option>
                  <option value="in_person">In person only</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="bio" className="label">About me</label>
                <textarea id="bio" rows={4} className="input-field resize-none" placeholder="Tell other students about yourself..." defaultValue={defaults.bio} {...register('bio')} />
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? <Spinner className="h-4 w-4 border-white/40 border-t-white" /> : 'Save Profile'}
              </button>
              <button type="button" className="btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </form>
        ) : (
          <div className="card p-6 sm:p-8">
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <div className="relative">
                <Avatar name={profile.full_name} url={profile.avatar_url} size="xl" className="!h-20 !w-20 !rounded-2xl !text-xl" />
                <button
                  onClick={() => fileRef.current?.click()}
                  className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white shadow-card transition-colors hover:bg-sage-light"
                  aria-label="Change profile picture"
                >
                  {busy ? <Spinner className="h-3 w-3" /> : <Upload className="h-3.5 w-3.5 text-forest" />}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => e.target.files?.[0] && handleAvatar(e.target.files[0])}
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-xl font-semibold text-charcoal [overflow-wrap:anywhere]">{profile.full_name}</h2>
                <p className="truncate text-sm text-charcoal-soft">{profile.degree || 'Student'}{profile.university ? ' · ' + profile.university : ''}</p>
                <p className="mt-0.5 text-sm text-charcoal-soft">{[profile.campus, profile.city].filter(Boolean).join(', ')}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {avgRating !== null ? (
                    <span className="flex items-center gap-1.5"><StarRating value={Math.round(avgRating)} size="sm" /><span className="text-sm font-semibold text-charcoal">{avgRating.toFixed(1)}</span></span>
                  ) : (
                    <span className="badge bg-ivory text-charcoal-soft">No reviews yet</span>
                  )}
                  <span className="badge bg-sage-light text-forest capitalize">{profile.learning_mode.replace('_', ' ')}</span>
                </div>
              </div>
            </div>
            <div className="mt-6 border-t border-line pt-6">
              <h3 className="label">About me</h3>
              <p className="leading-relaxed text-charcoal-soft">{profile.bio || 'You have not written a bio yet.'}</p>
            </div>
            <div className="mt-6 flex flex-wrap gap-6 border-t border-line pt-6 text-sm">
              <span className="text-charcoal-soft"><strong className="text-charcoal">{teachSkills.length}</strong> skills taught</span>
              <span className="text-charcoal-soft"><strong className="text-charcoal">{learnSkills.length}</strong> learning interests</span>
              <Link to="/feedback" className="font-semibold text-forest hover:underline">View my reviews ({feedback.length})</Link>
            </div>
          </div>
        )}

        {/* Availability */}
        <div className="card mt-6 p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-base font-semibold text-charcoal">
            <CalendarClock className="h-5 w-5 text-forest" /> My Availability
          </h2>
          <p className="mt-1 text-sm text-charcoal-soft">Weekly time slots when you are open to sessions.</p>
          <div className="mt-4 grid gap-2">
            {slots.length === 0 && <p className="text-sm text-charcoal-soft">No availability set yet. Add a slot below.</p>}
            {slots.map((s) => (
              <div key={s.id} className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-line bg-ivory px-4 py-2.5">
                <p className="min-w-0 text-sm font-medium text-charcoal [overflow-wrap:anywhere]">{s.available_day} · {s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)}</p>
                <button onClick={() => removeSlot(s.id)} className="text-xs font-semibold text-error hover:underline">Remove</button>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
            <select className="input-field" value={newSlot.day} onChange={(e) => setNewSlot({ ...newSlot, day: e.target.value })} aria-label="Day">
              {WEEK_DAYS.map((d) => <option key={d}>{d}</option>)}
            </select>
            <input type="time" className="input-field" value={newSlot.start} onChange={(e) => setNewSlot({ ...newSlot, start: e.target.value })} aria-label="Start time" />
            <input type="time" className="input-field" value={newSlot.end} onChange={(e) => setNewSlot({ ...newSlot, end: e.target.value })} aria-label="End time" />
            <button className="btn-secondary" onClick={addSlot}>Add Slot</button>
          </div>
        </div>
      </div>
    </div>
  );
}
