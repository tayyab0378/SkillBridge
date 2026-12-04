
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bot, CalendarPlus, RotateCcw, SendHorizonal, Sparkles, Star, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import Spinner from '@/components/Spinner';
import Alert from '@/components/Alert';

interface Partner {
  student_id: string;
  full_name: string;
  avatar_url: string | null;
  university: string;
  campus: string;
  city: string;
  learning_mode: string;
  skill_id: string;
  skill_name: string;
  skill_category: string;
  skill_proficiency: string;
  avg_rating: number;
  review_count: number;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  partners?: Partner[];
}

const suggestions = [
  'Recommend skills I could exchange on SkillBridge.',
  'Who can teach me Python?',
  'How do I request a session?',
  'How do online and in-person sessions differ?',
  'How do I find students from my university?',
];

function initials(name: string): string {
  return name.split(' ').map((p) => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
}

function PartnerCard({ partner, onRequest }: { partner: Partner; onRequest: (p: Partner) => void }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-white p-3 sm:flex-row sm:items-center">
      {partner.avatar_url ? (
        <img src={partner.avatar_url} alt="" className="h-10 w-10 shrink-0 rounded-full border border-line object-cover" />
      ) : (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage-light text-xs font-bold text-forest">{initials(partner.full_name)}</span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-charcoal">{partner.full_name}</p>
        <p className="truncate text-xs text-charcoal-soft">
          Teaches {partner.skill_name} · <span className="capitalize">{partner.skill_proficiency}</span>
          {[partner.campus, partner.city].filter(Boolean).length > 0 && ' · ' + [partner.campus, partner.city].filter(Boolean).join(', ')}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <span className="badge bg-sage-light text-forest">{partner.skill_category}</span>
          <span className="badge bg-ivory text-charcoal-soft capitalize">{partner.learning_mode.replace('_', ' ')}</span>
          {partner.review_count > 0 && (
            <span className="flex items-center gap-1 text-xs font-semibold text-charcoal">
              <Star className="h-3 w-3 fill-warning text-warning" /> {partner.avg_rating} ({partner.review_count})
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3 sm:flex-col sm:items-stretch sm:gap-1.5">
        <button onClick={() => onRequest(partner)} className="btn-primary flex-1 !px-3 !py-1.5 !text-xs sm:flex-none">
          <CalendarPlus className="h-3.5 w-3.5" /> Request Session
        </button>
        <Link to={'/students/' + partner.student_id} className="text-xs font-semibold text-forest hover:underline sm:text-center">
          View profile
        </Link>
      </div>
    </div>
  );
}

export default function Assistant() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        "Hi" + (profile?.full_name ? ' ' + profile.full_name.split(' ')[0] : '') + "! I'm the SkillBridge AI Assistant. I can recommend skills and learning partners, and explain how sessions, chat and profiles work. What would you like to know?",
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    setError('');
    const next: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setBusy(true);
    try {
      const url = import.meta.env.VITE_SUPABASE_URL + '/functions/v1/ai-assistant';
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) {
        throw new Error('Please sign in again to use the AI Assistant.');
      }
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + accessToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messages: next.slice(-12).map(({ role, content: c }) => ({ role, content: c })) }),
      });
      const data = await res.json().catch(() => ({}));
      console.log('AI Assistant response:', res.status, data);
      if (!res.ok) {
        throw new Error(data.error || 'The assistant is unavailable right now (' + res.status + ').');
      }
      if (typeof data.reply !== 'string') {
        throw new Error('Unexpected response from the assistant.');
      }
      const partners: Partner[] = Array.isArray(data.partners) ? data.partners : [];
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply, partners }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
  console.log('AI Assistant finally executed');
  setBusy(false);
}
  };

  const requestSession = (p: Partner) => {
    navigate('/students/' + p.student_id + '?request=1&skill=' + encodeURIComponent(p.skill_id));
  };

  const newChat = () => {
    setMessages([
      {
        role: 'assistant',
        content: "Fresh start! Ask me to recommend skills or learning partners, or ask anything about SkillBridge.",
      },
    ]);
    setError('');
    setInput('');
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-charcoal sm:text-3xl">SkillBridge AI Assistant</h1>
          <p className="mt-1.5 text-charcoal-soft">Your guide to getting the most out of SkillBridge.</p>
        </div>
        <button className="btn-secondary" onClick={newChat}>
          <RotateCcw className="h-4 w-4" /> New chat
        </button>
      </div>

      <div className="card mt-6 flex flex-col overflow-hidden" style={{ height: 'min(60vh, 38rem)' }}>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-ivory p-4 sm:p-6">
          {messages.map((m, i) => (
            <div key={i} className={'flex gap-3 ' + (m.role === 'user' ? 'justify-end' : '')}>
              {m.role === 'assistant' && (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest">
                  <Bot className="h-4 w-4 text-white" />
                </span>
              )}
              <div className="flex min-w-0 max-w-[85%] flex-col sm:max-w-[75%]">
                <div
                  className={
                    'rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-card ' +
                    (m.role === 'user' ? 'rounded-br-md bg-forest text-white' : 'rounded-bl-md border border-line bg-white text-charcoal')
                  }
                >
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.content}</p>
                </div>
                {m.partners && m.partners.length > 0 && (
                  <div className="mt-2 grid w-full min-w-0 gap-2 sm:w-[30rem]">
                    {m.partners.map((p) => (
                      <PartnerCard key={p.student_id + '-' + p.skill_id} partner={p} onRequest={requestSession} />
                    ))}
                  </div>
                )}
              </div>
              {m.role === 'user' && (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-light">
                  <User className="h-4 w-4 text-forest" />
                </span>
              )}
            </div>
          ))}
          {busy && (
            <div className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest">
                <Bot className="h-4 w-4 text-white" />
              </span>
              <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-line bg-white px-4 py-3 text-sm text-charcoal-soft shadow-card">
                <Spinner className="h-3.5 w-3.5" /> Thinking...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-line p-3 sm:p-4">
          {error && <div className="mb-3"><Alert kind="error">{error}</Alert></div>}
          {messages.length <= 1 && !error && (
            <div className="mb-3 flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button key={s} onClick={() => send(s)} className="badge border border-line bg-white !px-3 !py-2 text-charcoal-soft transition-colors hover:border-forest/30 hover:text-charcoal">
                  <Sparkles className="h-3 w-3" /> {s}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
            <input
              className="input-field flex-1"
              placeholder="Ask the assistant anything about SkillBridge..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-label="Message to the AI assistant"
            />
            <button type="submit" className="btn-primary !px-4" disabled={busy || !input.trim()} aria-label="Send">
              <SendHorizonal className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
