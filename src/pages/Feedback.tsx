
import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { fetchConfirmedSessions, fetchFeedbackFor, fetchMyFeedback, submitFeedback } from '@/lib/api';
import type { Feedback, Profile, SessionRequest } from '@/types/db';
import { formatSessionDate } from '@/lib/format';
import Avatar from '@/components/Avatar';
import Spinner from '@/components/Spinner';
import EmptyState from '@/components/EmptyState';
import Modal from '@/components/Modal';
import StarRating from '@/components/StarRating';
import Alert from '@/components/Alert';
import { useToast } from '@/components/Toast';

const UNKNOWN: Profile = { id: '', full_name: 'Student', avatar_url: null, university: '', campus: '', city: '', degree: '', semester: 1, bio: '', learning_mode: 'both', is_admin: false, created_at: '', updated_at: '' };

export default function Feedback() {
  const { profile } = useAuth();
  const toast = useToast();
  const [received, setReceived] = useState<Feedback[] | null>(null);
  const [given, setGiven] = useState<Feedback[] | null>(null);
  const [completed, setCompleted] = useState<SessionRequest[]>([]);
  const [reviewedSessions, setReviewedSessions] = useState<Set<string>>(new Set());
  const [reviewing, setReviewing] = useState<SessionRequest | null>(null);
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!profile) return;
    const [rec, giv, sessions] = await Promise.all([
      fetchFeedbackFor(profile.id),
      fetchMyFeedback(profile.id),
      fetchConfirmedSessions(profile.id),
    ]);
    setReceived(rec);
    setGiven(giv);
    setCompleted(sessions.filter((s) => s.status === 'completed'));
    setReviewedSessions(new Set(giv.map((f) => f.session_id)));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  if (!profile || received === null || given === null) {
    return <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>;
  }

  const partnerOf = (s: SessionRequest): Profile => (s.requester_id === profile.id ? (s.receiver ?? UNKNOWN) : (s.requester ?? UNKNOWN));
  const avg = received.length ? received.reduce((s, f) => s + f.rating, 0) / received.length : null;
  const pending = completed.filter((s) => !reviewedSessions.has(s.id));

  const openReview = (s: SessionRequest) => {
    setReviewing(s);
    setRating(0);
    setReview('');
    setError('');
  };

  const submit = async () => {
    if (!reviewing) return;
    if (rating === 0) { setError('Please choose a star rating.'); return; }
    setBusy(true);
    setError('');
    try {
      const partner = partnerOf(reviewing);
      await submitFeedback({
        session_id: reviewing.id,
        reviewer_id: profile.id,
        receiver_id: partner.id,
        rating,
        review: review.trim(),
      });
      setReviewing(null);
      toast('success', 'Thanks! Your review has been posted.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your review.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-charcoal sm:text-3xl">Feedback & Reviews</h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="card p-6 text-center sm:p-8">
          <p className="text-3xl font-semibold text-forest">{avg !== null ? avg.toFixed(1) : '-'}</p>
          <div className="mt-1 flex justify-center"><StarRating value={avg !== null ? Math.round(avg) : 0} size="sm" /></div>
          <p className="mt-2 text-sm text-charcoal-soft">Average rating</p>
        </div>
        <div className="card p-6 text-center sm:p-8">
          <p className="text-3xl font-semibold text-forest">{received.length}</p>
          <p className="mt-2 text-sm text-charcoal-soft">Reviews received</p>
        </div>
        <div className="card p-6 text-center sm:p-8">
          <p className="text-3xl font-semibold text-forest">{given.length}</p>
          <p className="mt-2 text-sm text-charcoal-soft">Reviews you wrote</p>
        </div>
      </div>

      {pending.length > 0 && (
        <div className="card mt-6 p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-charcoal">Sessions waiting for your review</h2>
          <p className="mt-1 text-sm text-charcoal-soft">Share how the session went - your partner will appreciate it.</p>
          <div className="mt-4 grid gap-3">
            {pending.map((s) => {
              const partner = partnerOf(s);
              return (
                <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-ivory px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={partner.full_name} url={partner.avatar_url} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-charcoal">{s.skill_title} with {partner.full_name}</p>
                      <p className="text-xs text-charcoal-muted">{formatSessionDate(s.proposed_date, s.proposed_start_time)}</p>
                    </div>
                  </div>
                  <button className="btn-secondary !py-2 !text-xs" onClick={() => openReview(s)}>
                    <Star className="h-3.5 w-3.5" /> Leave review
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-charcoal">Reviews about you</h2>
          {received.length === 0 ? (
            <EmptyState icon={Star} title="No reviews yet" description="Complete a session and your partner can review you here." />
          ) : (
            <div className="mt-4 grid gap-4">
              {received.map((f) => (
                <div key={f.id} className="rounded-xl border border-line p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2.5">
                      <Avatar name={f.reviewer?.full_name ?? 'Student'} url={f.reviewer?.avatar_url} size="sm" />
                      <span className="text-sm font-semibold text-charcoal">{f.reviewer?.full_name ?? 'Student'}</span>
                    </span>
                    <StarRating value={f.rating} size="sm" />
                  </div>
                  {f.review && <p className="mt-2.5 text-sm leading-relaxed text-charcoal-soft [overflow-wrap:anywhere]">"{f.review}"</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-charcoal">Reviews you wrote</h2>
          {given.length === 0 ? (
            <EmptyState icon={Star} title="Nothing here yet" description="After completing a session, leave a review for your partner." />
          ) : (
            <div className="mt-4 grid gap-4">
              {given.map((f) => (
                <div key={f.id} className="rounded-xl border border-line p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2.5">
                      <Avatar name={f.receiver?.full_name ?? 'Student'} url={f.receiver?.avatar_url} size="sm" />
                      <span className="text-sm font-semibold text-charcoal">{f.receiver?.full_name ?? 'Student'}</span>
                    </span>
                    <StarRating value={f.rating} size="sm" />
                  </div>
                  {f.review && <p className="mt-2.5 text-sm leading-relaxed text-charcoal-soft [overflow-wrap:anywhere]">"{f.review}"</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal open={reviewing !== null} onClose={() => setReviewing(null)} title="Leave a review">
        {reviewing && (
          <div>
            <p className="text-sm text-charcoal-soft">
              How was <strong className="text-charcoal">{reviewing.skill_title}</strong> with {partnerOf(reviewing).full_name}?
            </p>
            <div className="mt-4"><StarRating value={rating} size="lg" onChange={setRating} /></div>
            <textarea
              rows={4}
              className="input-field mt-4 resize-none"
              placeholder="What went well? What could be better?"
              value={review}
              onChange={(e) => setReview(e.target.value)}
            />
            {error && <Alert kind="error">{error}</Alert>}
            <div className="mt-5 flex justify-end gap-3">
              <button className="btn-secondary" onClick={() => setReviewing(null)}>Cancel</button>
              <button className="btn-primary" onClick={submit} disabled={busy}>{busy ? 'Posting...' : 'Post review'}</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
