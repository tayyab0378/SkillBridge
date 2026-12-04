import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Compass, TrendingUp } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const features = [
  {
    icon: BookOpen,
    title: 'Teach a Skill',
    text: 'Share what you know — from coding to guitar — and build your teaching experience while helping classmates succeed.',
  },
  {
    icon: Compass,
    title: 'Discover Skills',
    text: 'Browse skills offered by students across departments and find the perfect match for what you want to learn next.',
  },
  {
    icon: TrendingUp,
    title: 'Grow Together',
    text: 'Exchange knowledge, earn ratings, and grow your network one session at a time. Learning is better together.',
  },
];

export default function Landing() {
  const { profile } = useAuth();

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ivory">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-sage/60 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 right-1/3 h-72 w-72 rounded-full bg-mint/30 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:py-28 md:px-6 lg:grid-cols-2 lg:px-8 lg:py-32">
          <div className="min-w-0">
            <span className="mb-6 inline-block max-w-full rounded-full bg-sage px-4 py-1.5 text-center text-xs font-semibold uppercase tracking-widest text-forest [overflow-wrap:anywhere]">
              Peer-to-Peer Student Skill Exchange
            </span>
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-forest [overflow-wrap:anywhere] sm:text-5xl lg:text-6xl">
              Your skills can take someone further.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-charcoal-soft sm:text-lg">
              SkillBridge connects students who want to learn with students who can teach.
              List your skills, discover classmates across departments, and grow together through
              one-on-one sessions.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link to={profile ? '/dashboard' : '/register'} className="btn-primary w-full sm:w-auto">
                {profile ? 'Go to Dashboard' : 'Create Account'} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/explore" className="btn-secondary w-full sm:w-auto">
                Explore Skills
              </Link>
            </div>
          </div>

          {/* Decorative skill-exchange illustration; contains no real student directory data. */}
          <div aria-hidden className="relative hidden lg:block">
            <div className="card relative z-10 ml-auto max-w-sm rounded-3xl p-6">
              <div className="flex items-center gap-3">
                <img
                  src="https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=128"
                  alt=""
                  className="h-12 w-12 rounded-full border border-line object-cover"
                />
                <div>
                  <p className="text-sm font-semibold text-charcoal">Skill sharing</p>
                  <p className="text-xs text-charcoal-soft">Learn from your community</p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-sage p-4">
                <ArrowRight className="h-5 w-5 shrink-0 text-forest" />
                <div>
                  <p className="text-sm font-semibold text-charcoal">Share knowledge</p>
                  <p className="text-xs text-charcoal-soft">Teach, learn and grow together</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="badge bg-sage-light text-forest">Programming</span>
                <span className="badge bg-sage-light text-forest">Music</span>
                <span className="badge bg-sage-light text-forest">Design</span>
              </div>
            </div>
            <div className="absolute -bottom-6 -left-6 z-20 rounded-2xl bg-forest px-5 py-4 shadow-cardHover">
              <p className="text-2xl font-bold text-white">Skills</p>
              <p className="text-xs font-semibold uppercase tracking-wide text-mint">exchanged together</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-20 md:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card min-w-0 p-6 transition-all duration-200 hover:shadow-cardHover sm:p-7">
              <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-sage-light">
                <Icon className="h-6 w-6 text-forest" />
              </span>
              <h2 className="text-xl font-semibold text-charcoal">{title}</h2>
              <p className="mt-2.5 leading-relaxed text-charcoal-soft">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Public call to action */}
      <section className="mx-auto max-w-6xl px-4 pb-24 md:px-6 lg:px-8">
        <div className="rounded-3xl bg-forest px-6 py-14 text-center sm:px-8">
          <h2 className="text-2xl font-semibold text-white [overflow-wrap:anywhere] sm:text-3xl">
            Ready to share what you know?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-white/75">
            Join SkillBridge today and turn your skills into someone else's breakthrough.
          </p>
          <Link to={profile ? '/dashboard' : '/register'} className="btn-primary mt-8 bg-white text-forest hover:bg-mint">
            {profile ? 'Go to Dashboard' : 'Create Account'} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
