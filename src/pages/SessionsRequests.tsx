import { useEffect, useState } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { CalendarClock, Video, MapPin, Star } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';
import Alert from '@/components/Alert';
import Avatar from '@/components/Avatar';
import StarRating from '@/components/StarRating';
import Spinner from '@/components/Spinner';
import EmptyState from '@/components/EmptyState';
import type { ReactNode } from 'react';
import { ensureSessionMeetingLink, fetchSessionRequests, submitFeedback as submitFeedbackApi, updateSessionRequest } from '@/lib/api';
import type { SessionRequest, SessionStatus } from '@/types/db';

function formatSessionTime(r: SessionRequest): string {
  const d = new Date(r.proposed_date + 'T' + r.proposed_start_time);
  return d.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

const statusBadge: Record<SessionStatus, string> = {
  pending: 'bg-warning/10 text-warning',
  accepted: 'bg-success/10 text-success',
  declined: 'bg-error/10 text-error',
  alternative_proposed: 'bg-warning/10 text-warning',
  confirmed: 'bg-success/10 text-success',
  completed: 'bg-sage-light text-forest',
  cancelled: 'bg-error/10 text-error',
};

const statusLabel: Record<SessionStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  declined: 'Declined',
  alternative_proposed: 'Alternative Proposed',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

interface AltForm { date: string; startTime: string; endTime: string; }
interface MeetForm { meeting_location: string; }
interface FeedbackForm { rating: number; review: string; }

export default function SessionsRequests() {
  const { profile } = useAuth();
  const toast = useToast();
  const [requests, setRequests] = useState<SessionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [altTarget, setAltTarget] = useState<SessionRequest | null>(null);
  const [meetTarget, setMeetTarget] = useState<SessionRequest | null>(null);
  const [feedbackTarget, setFeedbackTarget] = useState<SessionRequest | null>(null);
  const [cancelTarget, setCancelTarget] = useState<SessionRequest | null>(null);
  const [fbError, setFbError] = useState('');

  const altForm = useForm<AltForm>();
  const meetForm = useForm<MeetForm>();
  const fbForm = useForm<FeedbackForm>({ defaultValues: { rating: 0, review: '' } });

  const load = async () => {
    if (!profile) return;
    try {
      const data = await fetchSessionRequests(profile.id);
      setRequests(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load sessions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  if (!profile) return null;

  const me = profile.id;
  const incoming = requests.filter((r) => r.receiver_id === me && r.status === 'pending');
  const outgoing = requests.filter((r) => r.requester_id === me);
  const byStatus = (statuses: SessionStatus[]) => requests.filter((r) => statuses.includes(r.status));
  const other = (r: SessionRequest) => (r.requester_id === me ? r.receiver : r.requester);

  const act = async (id: string, updates: Parameters<typeof updateSessionRequest>[1], successMsg: string) => {
    setBusyId(id);
    try {
      await updateSessionRequest(id, updates);
      toast('success', successMsg);
      await load();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const hasConflict = (r: SessionRequest, date: string, time: string) =>
    requests.some(
      (x) =>
        x.id !== r.id &&
        x.status === 'confirmed' &&
        x.proposed_date === date &&
        x.proposed_start_time === time,
    );

  const submitAlt: SubmitHandler<AltForm> = async (data) => {
    if (!altTarget) return;
    if (hasConflict(altTarget, data.date, data.startTime)) {
      toast('error', 'You already have a confirmed session at that date and time.');
      return;
    }
    await act(
      altTarget.id,
      {
        alternative_date: data.date,
        alternative_start_time: data.startTime,
        alternative_end_time: data.endTime || null,
        status: 'alternative_proposed',
      },
      'Alternative time proposed.',
    );
    setAltTarget(null);
  };

  const submitMeet: SubmitHandler<MeetForm> = async (data) => {
    if (!meetTarget) return;
    await act(meetTarget.id, { meeting_location: data.meeting_location }, 'Session location saved.');
    setMeetTarget(null);
  };

  const submitFeedback: SubmitHandler<FeedbackForm> = async (data) => {
    if (!feedbackTarget) return;
    if (!data.rating || data.rating < 1) {
      setFbError('Please select a star rating.');
      return;
    }
    setBusyId(feedbackTarget.id);
    try {
      await submitFeedbackApi({
        session_id: feedbackTarget.id,
        reviewer_id: me,
        receiver_id: feedbackTarget.requester_id === me ? feedbackTarget.receiver_id : feedbackTarget.requester_id,
        rating: data.rating,
        review: data.review,
      });
      toast('success', 'Thank you! Your feedback has been submitted.');
      setFeedbackTarget(null);
      fbForm.reset({ rating: 0, review: '' });
      await load();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not submit feedback.';
      setFbError(msg.includes('duplicate') ? 'You have already reviewed this session.' : msg);
    } finally {
      setBusyId(null);
    }
  };

  const cardActions = (r: SessionRequest): ReactNode => {
    const iAmRequester = r.requester_id === me;
    const busy = busyId === r.id;
    return (
      <div className="mt-4 flex flex-wrap gap-2">
        {r.receiver_id === me && r.status === 'pending' && (
          <>
            <button className="btn-primary !px-4 !py-2 text-sm" disabled={busy} onClick={() => act(r.id, { status: 'accepted' }, 'Request accepted.')}>
              Accept
            </button>
            <button className="btn-danger !px-4 !py-2 text-sm" disabled={busy} onClick={() => act(r.id, { status: 'declined' }, 'Request declined.')}>
              Decline
            </button>
            <button
              className="btn-secondary !px-4 !py-2 text-sm"
              onClick={() => {
                setAltTarget(r);
                altForm.reset({ date: r.proposed_date, startTime: r.proposed_start_time, endTime: r.proposed_end_time ?? '' });
              }}
            >
              Suggest Alternative
            </button>
          </>
        )}
        {r.requester_id === me && r.status === 'alternative_proposed' && (
          <button
            className="btn-primary !px-4 !py-2 text-sm"
            disabled={busy}
            onClick={() =>
              act(
                r.id,
                {
                  proposed_date: r.alternative_date!,
                  proposed_start_time: r.alternative_start_time!,
                  proposed_end_time: r.alternative_end_time,
                  alternative_date: null,
                  alternative_start_time: null,
                  alternative_end_time: null,
                  status: 'confirmed',
                },
                'Alternative time confirmed.',
              )
            }
          >
            Accept Alternative Time
          </button>
        )}
        {r.receiver_id === me && r.status === 'accepted' && (
          <button className="btn-primary !px-4 !py-2 text-sm" disabled={busy} onClick={() => act(r.id, { status: 'confirmed' }, 'Session confirmed.')}>
            Confirm
          </button>
        )}
        {r.status === 'confirmed' && (
          <>
            {r.session_mode === 'online' && (
              <button
                className="btn-primary !px-4 !py-2 text-sm"
                disabled={busy}
                onClick={async () => {
                  setBusyId(r.id);
                  try {
                    const link = await ensureSessionMeetingLink(r.id);
                    if (!r.meeting_link) await load();
                    window.open(link, '_blank', 'noopener,noreferrer');
                  } catch (err) {
                    toast('error', err instanceof Error ? err.message : 'Could not open the meeting link.');
                  } finally {
                    setBusyId(null);
                  }
                }}
              >
                <Video className="h-4 w-4" /> {r.meeting_link ? 'Join Meeting' : 'Start Meeting'}
              </button>
            )}
            {r.session_mode === 'in_person' && (
              <button
                className="btn-secondary !px-4 !py-2 text-sm"
                onClick={() => {
                  setMeetTarget(r);
                  meetForm.reset({ meeting_location: r.meeting_location });
                }}
              >
                <MapPin className="h-4 w-4" /> {r.meeting_location ? 'Edit Location' : 'Add Location'}
              </button>
            )}
            <button className="btn-danger !px-4 !py-2 text-sm" disabled={busy} onClick={() => setCancelTarget(r)}>
              Cancel
            </button>
          </>
        )}
        {r.status === 'accepted' && r.requester_id === me && (
          <p className="text-xs text-charcoal-muted">Waiting for {other(r)?.full_name.split(' ')[0]} to confirm.</p>
        )}
        {(r.status === 'accepted' || r.status === 'confirmed') && new Date(r.proposed_date + 'T' + r.proposed_start_time) < new Date() && (
          <button className="btn-secondary !px-4 !py-2 text-sm" disabled={busy} onClick={() => act(r.id, { status: 'completed' }, 'Session marked as completed.')}>
            Mark as Completed
          </button>
        )}
        {r.status === 'completed' && !iAmRequester && (
          <button
            className="btn-primary !px-4 !py-2 text-sm"
            onClick={() => {
              setFeedbackTarget(r);
              setFbError('');
              fbForm.reset({ rating: 0, review: '' });
            }}
          >
            <Star className="h-4 w-4" /> Leave Feedback
          </button>
        )}
        {r.status === 'completed' && iAmRequester && (
          <button
            className="btn-primary !px-4 !py-2 text-sm"
            onClick={() => {
              setFeedbackTarget(r);
              setFbError('');
              fbForm.reset({ rating: 0, review: '' });
            }}
          >
            <Star className="h-4 w-4" /> Leave Feedback
          </button>
        )}
      </div>
    );
  };

  const renderCard = (r: SessionRequest) => {
    const o = other(r);
    if (!o) return null;
    return (
      <div key={r.id} className="card min-w-0 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={o.full_name} url={o.avatar_url} size="md" />
            <div className="min-w-0">
              <Link to={'/students/' + o.id} className="block truncate font-semibold text-charcoal hover:text-forest">
                {o.full_name}
              </Link>
              <p className="truncate text-xs text-charcoal-soft">
                {r.requester_id === me ? 'You requested' : 'Requested you'} · {r.session_mode === 'online' ? 'Online' : 'In person'}
              </p>
            </div>
          </div>
          <span className={'badge shrink-0 ' + statusBadge[r.status]}>{statusLabel[r.status]}</span>
        </div>
        <div className="mt-3 min-w-0">
          <p className="text-sm font-semibold text-charcoal [overflow-wrap:anywhere]">{r.skill_title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-charcoal-soft">
            <CalendarClock className="h-3.5 w-3.5 shrink-0" /> {formatSessionTime(r)}
          </p>
          {r.status === 'alternative_proposed' && r.alternative_date && (
            <p className="mt-1 rounded-xl bg-sage-light/60 px-3 py-2 text-sm text-forest">
              Alternative proposed: {new Date(r.alternative_date + 'T' + (r.alternative_start_time ?? '')).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
            </p>
          )}
          {r.meeting_link && (
            <a href={r.meeting_link} target="_blank" rel="noopener noreferrer" className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-forest hover:underline [overflow-wrap:anywhere]">
              <Video className="h-3.5 w-3.5 shrink-0" /> Join meeting
            </a>
          )}
          {r.meeting_location && (
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-charcoal-soft">
              <MapPin className="h-3.5 w-3.5 shrink-0" /> {r.meeting_location}
            </p>
          )}
          {r.message && <p className="mt-2 rounded-xl bg-ivory p-3 text-sm text-charcoal-soft [overflow-wrap:anywhere]">"{r.message}"</p>}
        </div>
        {cardActions(r)}
      </div>
    );
  };

  const renderSection = (title: string, items: ReactNode[], emptyText: string) => (
    <section className="mt-8">
      <h2 className="text-lg font-semibold text-charcoal">{title}</h2>
      {items.length === 0 ? (
        <div className="mt-3"><EmptyState icon={CalendarClock} title="Nothing here" description={emptyText} /></div>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">{items}</div>
      )}
    </section>
  );

  return (
    <div>
      <h1 className="text-2xl font-semibold text-charcoal sm:text-3xl">Sessions & Requests</h1>
      <p className="mt-1.5 text-charcoal-soft">Manage session requests, online meetings and in-person meetups.</p>

      {error && <div className="mt-6"><Alert kind="error">{error}</Alert></div>}

      {loading ? (
        <div className="mt-10 flex justify-center"><Spinner className="h-8 w-8" /></div>
      ) : (
        <>
          {renderSection('Incoming Requests', incoming.map(renderCard), 'No incoming requests right now.')}
          {renderSection('Outgoing Requests', outgoing.map(renderCard), 'You have not sent any session requests yet.')}
          {renderSection('Confirmed Sessions', byStatus(['confirmed']).map(renderCard), 'No confirmed sessions yet.')}
          {renderSection('Completed', byStatus(['completed']).map(renderCard), 'No completed sessions yet.')}
          {renderSection('Declined & Cancelled', byStatus(['declined', 'cancelled']).map(renderCard), 'No declined or cancelled sessions.')}
        </>
      )}

      <Modal open={altTarget !== null} onClose={() => setAltTarget(null)} title="Suggest Alternative Time">
        <form onSubmit={altForm.handleSubmit(submitAlt)} noValidate>
          <p className="mb-4 text-sm text-charcoal-soft">Propose a different date and time for "{altTarget?.skill_title}".</p>
          <div className="mb-4">
            <label htmlFor="alt-date" className="label">Date</label>
            <input id="alt-date" type="date" className="input-field" {...altForm.register('date', { required: true })} />
            {altForm.formState.errors.date && <p className="mt-1.5 text-xs font-medium text-error">Please choose a date.</p>}
          </div>
          <div className="mb-6 grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="alt-start" className="label">Start</label>
              <input id="alt-start" type="time" className="input-field" {...altForm.register('startTime', { required: true })} />
              {altForm.formState.errors.startTime && <p className="mt-1.5 text-xs font-medium text-error">Required</p>}
            </div>
            <div>
              <label htmlFor="alt-end" className="label">End</label>
              <input id="alt-end" type="time" className="input-field" {...altForm.register('endTime')} />
            </div>
          </div>
          <button type="submit" className="btn-primary w-full">Send Suggestion</button>
        </form>
      </Modal>

      <Modal open={meetTarget !== null} onClose={() => setMeetTarget(null)} title="Meeting Location">
        <form onSubmit={meetForm.handleSubmit(submitMeet)} noValidate>
          <div className="mb-4">
            <label htmlFor="meet-loc" className="label">Public meeting location</label>
            <input id="meet-loc" className="input-field" placeholder="e.g. Main campus library" {...meetForm.register('meeting_location')} />
          </div>
          <button type="submit" className="btn-primary w-full">Save</button>
        </form>
      </Modal>

      <Modal open={feedbackTarget !== null} onClose={() => setFeedbackTarget(null)} title="Leave Feedback">
        <form onSubmit={fbForm.handleSubmit(submitFeedback)} noValidate>
          {fbError && <Alert kind="error">{fbError}</Alert>}
          <p className="mb-4 text-sm text-charcoal-soft">How was your session for "{feedbackTarget?.skill_title}"?</p>
          <div className="mb-5 flex justify-center">
            <StarRating value={fbForm.watch('rating')} onChange={(v) => fbForm.setValue('rating', v)} size="lg" />
          </div>
          <div className="mb-6">
            <label htmlFor="fb-review" className="label">Written review (optional)</label>
            <textarea id="fb-review" rows={3} className="input-field resize-none" placeholder="What went well? What could be better?" {...fbForm.register('review')} />
          </div>
          <button type="submit" className="btn-primary w-full" disabled={busyId !== null}>Submit Feedback</button>
        </form>
      </Modal>

      <ConfirmDialog
        open={cancelTarget !== null}
        title="Cancel this session?"
        message={'This will cancel the ' + (cancelTarget?.skill_title ?? '') + ' session. The other student will be notified.'}
        confirmLabel="Cancel Session"
        onConfirm={() => {
          if (cancelTarget) act(cancelTarget.id, { status: 'cancelled' }, 'Session cancelled.');
          setCancelTarget(null);
        }}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
