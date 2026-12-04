import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { MessageCircle, Search, SendHorizonal, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAppData } from '@/context/AppDataContext';
import { useToast } from '@/components/Toast';
import Avatar from '@/components/Avatar';
import Spinner from '@/components/Spinner';
import EmptyState from '@/components/EmptyState';
import { supabase } from '@/lib/supabase';
import { fetchConversations, fetchMessages, fetchProfile, sendMessage, startConversation } from '@/lib/api';
import type { Conversation, Message, Profile } from '@/types/db';

interface ConversationDisplay {
  id: string;
  other: Profile | null;
  lastMessage: string;
  lastAt: string;
  unread: number;
}

export default function Chat() {
  const { profile } = useAuth();
  const { refreshUnread } = useAppData();
  const toast = useToast();
  const location = useLocation() as { state?: { conversationWith?: string } };
  const [conversations, setConversations] = useState<ConversationDisplay[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'thread'>('list');
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    if (!profile) return;
    try {
      const convs: Conversation[] = await fetchConversations(profile.id);
      const displays = await Promise.all(
        convs.map(async (c) => {
          const { data: participants } = await supabase
            .from('conversation_participants')
            .select('student_id')
            .eq('conversation_id', c.id);
          const otherId = (participants ?? []).map((p) => p.student_id).find((id) => id !== profile.id);
          const other = otherId ? await fetchProfile(otherId) : null;
          const msgs = [...(c.messages ?? [])].sort(
            (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
          );
          const last = msgs[msgs.length - 1];
          const unread = msgs.filter((m) => m.sender_id !== profile.id && !m.read_at).length;
          return {
            id: c.id,
            other,
            lastMessage: last?.content ?? 'No messages yet',
            lastAt: last?.created_at ?? c.created_at,
            unread,
          } as ConversationDisplay;
        }),
      );
      displays.sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime());
      setConversations(displays);
      return displays;
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not load conversations.');
    }
  }, [profile, toast]);

  useEffect(() => {
    (async () => {
      const displays = await loadConversations();
      setLoading(false);
      const targetStudent = location.state?.conversationWith;
      if (targetStudent) {
        try {
          const convId = await startConversation(targetStudent);
          setActiveId(convId);
          setMobileView('thread');
          await loadConversations();
        } catch (err) {
          toast('error', err instanceof Error ? err.message : 'Could not open chat.');
        }
      } else if (displays && displays.length > 0) {
        setActiveId((prev) => prev ?? displays[0].id);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  useEffect(() => {
    if (!activeId || !profile) return;
    (async () => {
      const msgs = await fetchMessages(activeId);
      setMessages(msgs);
      await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .eq('conversation_id', activeId)
        .neq('sender_id', profile.id)
        .is('read_at', null);
      refreshUnread();
    })();
  }, [activeId, profile, refreshUnread]);

  useEffect(() => {
    if (!activeId) return;
    const channel = supabase
      .channel('chat-' + activeId)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: 'conversation_id=eq.' + activeId },
        (payload) => {
          const newMsg = payload.new as Message;
          setMessages((prev) => (prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg]));
          if (newMsg.sender_id !== profile?.id) {
            supabase
              .from('messages')
              .update({ read_at: new Date().toISOString() })
              .eq('id', newMsg.id)
              .is('read_at', null)
              .then(() => refreshUnread());
          }
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeId, profile?.id, refreshUnread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const activeConv = conversations.find((c) => c.id === activeId);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.other?.full_name.toLowerCase().includes(q) ||
        c.lastMessage.toLowerCase().includes(q),
    );
  }, [conversations, search]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId || !profile || !input.trim()) return;
    setSending(true);
    try {
      await sendMessage(activeId, profile.id, input.trim());
      setInput('');
      const msgs = await fetchMessages(activeId);
      setMessages(msgs);
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Message failed to send.');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>;
  }

  if (!profile) return null;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-charcoal sm:text-3xl">Chat</h1>
      <p className="mt-1.5 text-charcoal-soft">Private, real-time conversations with other students.</p>

      {conversations.length === 0 && !activeId ? (
        <div className="mt-6">
          <EmptyState
            icon={MessageCircle}
            title="No conversations yet"
            description="Open a student's profile from Explore Students and click Message to start your first conversation."
          />
        </div>
      ) : (
        <div className="card mt-6 grid min-h-0 overflow-hidden md:grid-cols-[280px_1fr]" style={{ height: 'min(65vh, 40rem)' }}>
          {/* Conversation list */}
          <div
            className={
              'flex min-h-0 flex-col border-line md:border-r ' +
              (mobileView === 'thread' ? 'hidden md:flex' : 'flex')
            }
          >
            <div className="border-b border-line p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
                <input
                  type="search"
                  className="input-field !py-2 pl-9 text-sm"
                  placeholder="Search conversations..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {filtered.length === 0 && <p className="p-4 text-sm text-charcoal-soft">No conversations match.</p>}
              {filtered.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setActiveId(c.id);
                    setMobileView('thread');
                  }}
                  className={
                    'flex w-full min-w-0 items-center gap-3 border-b border-line px-4 py-3 text-left transition-colors hover:bg-sage-light/50 ' +
                    (activeId === c.id ? 'bg-sage-light/70' : '')
                  }
                >
                  <Avatar name={c.other?.full_name ?? '?'} url={c.other?.avatar_url} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-charcoal">{c.other?.full_name ?? 'Unknown'}</p>
                      {c.unread > 0 && (
                        <span className="shrink-0 rounded-full bg-forest px-2 py-0.5 text-xs font-bold text-white">{c.unread}</span>
                      )}
                    </div>
                    <p className="truncate text-xs text-charcoal-soft">{c.lastMessage}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Thread */}
          <div className={'flex min-h-0 min-w-0 flex-col ' + (mobileView === 'list' ? 'hidden md:flex' : 'flex')}>
            {activeConv ? (
              <>
                <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                  <button className="rounded-lg p-1.5 text-charcoal-soft hover:bg-sage-light md:hidden" onClick={() => setMobileView('list')} aria-label="Back to conversations">
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <Avatar name={activeConv.other?.full_name ?? '?'} url={activeConv.other?.avatar_url} size="sm" />
                  <Link to={'/students/' + activeConv.other?.id} className="min-w-0 truncate text-sm font-semibold text-charcoal hover:text-forest">
                    {activeConv.other?.full_name ?? 'Unknown'}
                  </Link>
                </div>
                <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-ivory p-4">
                  {messages.map((m) => {
                    const mine = m.sender_id === profile.id;
                    return (
                      <div key={m.id} className={'flex ' + (mine ? 'justify-end' : 'justify-start')}>
                        <div
                          className={
                            'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-card sm:max-w-[70%] ' +
                            (mine ? 'rounded-br-md bg-forest text-white' : 'rounded-bl-md border border-line bg-white text-charcoal')
                          }
                        >
                          <p className="[overflow-wrap:anywhere] whitespace-pre-wrap">{m.content}</p>
                          <p className={'mt-1 text-right text-[10px] ' + (mine ? 'text-white/60' : 'text-charcoal-muted')}>
                            {new Date(m.created_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                            {mine && m.read_at ? ' · Read' : ''}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={bottomRef} />
                </div>
                <form onSubmit={handleSend} className="flex gap-2 border-t border-line p-3">
                  <input
                    className="input-field flex-1"
                    placeholder="Type a message..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    aria-label="Message"
                  />
                  <button type="submit" className="btn-primary !px-4" disabled={sending || !input.trim()} aria-label="Send message">
                    <SendHorizonal className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="hidden items-center justify-center text-sm text-charcoal-soft md:flex">
                Select a conversation to start chatting.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
