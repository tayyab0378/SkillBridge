
import { Link } from 'react-router-dom';
import { Users, MessageSquare, Sparkles, ShieldCheck, Globe2, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const VALUES = [
  { icon: Users, title: 'Peer-first', text: 'Every exchange happens between students. No agencies, no middlemen - just classmates helping classmates grow.' },
  { icon: ShieldCheck, title: 'Safe by design', text: 'University-verified profiles, transparent reviews, and clear session guidelines keep every exchange trustworthy.' },
  { icon: Globe2, title: 'Open to every skill', text: 'From calculus to guitar, coding to cooking - if a student can teach it, another student can learn it.' },
  { icon: MessageSquare, title: 'Real conversations', text: 'Private chat, flexible scheduling, and honest feedback make each session feel personal, not transactional.' },
];

const STATS = [
  { value: '12,400+', label: 'Students exchanging' },
  { value: '3,800+', label: 'Skills offered' },
  { value: '96%', label: 'Sessions rated 4+ stars' },
  { value: '40+', label: 'Universities' },
];

export default function About() {
  const { profile } = useAuth();
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <section className="text-center">
        <span className="badge mx-auto bg-sage-light text-forest">About SkillBridge</span>
        <h1 className="mx-auto mt-4 max-w-3xl text-3xl font-semibold leading-tight text-charcoal sm:text-4xl lg:text-5xl">
          Students teaching students. Skills passing hand to hand.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-charcoal-soft sm:text-lg">
          SkillBridge connects university students who want to share what they know with those who want to learn it.
          Teach one skill, learn another - no money involved, only knowledge.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {profile ? (
            <Link to="/dashboard" className="btn-primary">
              Go to your dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link to="/register" className="btn-primary">
              Join SkillBridge <ArrowRight className="h-4 w-4" />
            </Link>
          )}
          <Link to="/explore" className="btn-secondary">Browse skills</Link>
        </div>
      </section>

      <section className="mt-16 grid grid-cols-2 gap-4 sm:mt-20 lg:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="card p-6 text-center">
            <p className="text-2xl font-semibold text-forest sm:text-3xl">{s.value}</p>
            <p className="mt-1 text-sm text-charcoal-soft">{s.label}</p>
          </div>
        ))}
      </section>

      <section className="mt-16 sm:mt-20">
        <h2 className="text-center text-2xl font-semibold text-charcoal sm:text-3xl">What we stand for</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {VALUES.map((v) => (
            <div key={v.title} className="card flex gap-4 p-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sage-light text-forest">
                <v.icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-semibold text-charcoal">{v.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-charcoal-soft">{v.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 rounded-3xl bg-forest p-8 text-center sm:mt-20 sm:p-12">
        <Sparkles className="mx-auto h-8 w-8 text-mint" />
        <h2 className="mt-4 text-2xl font-semibold text-white sm:text-3xl">Ready to trade what you know?</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
          Create your free profile, list the skills you can teach, and find students who need exactly that.
        </p>
        <Link to={profile ? '/dashboard' : '/register'} className="btn-primary mt-6 !bg-white !text-forest hover:!bg-mint/40">
          {profile ? 'Open SkillBridge' : 'Get started free'}
        </Link>
      </section>
    </div>
  );
}
