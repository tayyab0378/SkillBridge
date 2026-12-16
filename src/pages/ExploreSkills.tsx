
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { PageSkeleton } from '@/components/Spinner';
import Alert from '@/components/Alert';
import Modal from '@/components/Modal';
import { fetchStudentSkills } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { StudentSkill } from '@/types/db';
import { PROFICIENCY_LEVELS, SKILL_CATEGORIES } from '@/types/db';

interface SkillListing {
  skillId: string;
  name: string;
  category: string;
  description: string;
  levels: string[];
  studentId: string;
  providerCount: number;
}

export default function ExploreSkills() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const [studentSkills, setStudentSkills] = useState<StudentSkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [proficiency, setProficiency] = useState('All');
  const [selectedSkill, setSelectedSkill] = useState<SkillListing | null>(null);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const skills = await fetchStudentSkills();

        if (active) {
          setStudentSkills(skills);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Could not load skills.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Show only teaching skills from other students.
  // Hide the currently logged-in student's own skills.
  const listings = useMemo(() => {
    const grouped = new Map<string, SkillListing>();

    studentSkills
      .filter(
        (item) =>
          item.skill_type === 'teach' &&
          item.skill &&
          (!profile || item.student_id !== profile.id)
      )
      .forEach((item) => {
        const skillId = item.skill_id || item.skill!.id;
        const existing = grouped.get(skillId);

        if (existing) {
          if (!existing.levels.includes(item.proficiency)) {
            existing.levels.push(item.proficiency);
          }

          existing.providerCount += 1;

          if (!existing.description && item.description) {
            existing.description = item.description;
          }
        } else {
          grouped.set(skillId, {
            skillId,
            name: item.skill!.name,
            category: item.skill!.category,
            description: item.description || item.skill!.description || '',
            levels: [item.proficiency],
            studentId: item.student_id,
            providerCount: 1,
          });
        }
      });

    return Array.from(grouped.values());
  }, [studentSkills, profile?.id]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();

    return listings.filter((skill) => {
      const matchesQuery =
        q === '' ||
        skill.name.toLowerCase().includes(q) ||
        skill.description.toLowerCase().includes(q) ||
        skill.category.toLowerCase().includes(q);

      const matchesCategory =
        category === 'All' || skill.category === category;

      const matchesProficiency =
        proficiency === 'All' || skill.levels.includes(proficiency);

      return matchesQuery && matchesCategory && matchesProficiency;
    });
  }, [listings, query, category, proficiency]);

  const handleSkillClick = (skill: SkillListing) => {
    if (!profile) {
      setSelectedSkill(skill);
      return;
    }

    navigate(`/students/${skill.studentId}`);
  };

  const clearFilters = () => {
    setQuery('');
    setCategory('All');
    setProficiency('All');
  };

  return (
    <section className="w-full min-w-0">
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-forest">
            Discover and learn
          </p>

          <h1 className="mt-1 text-2xl font-semibold text-charcoal sm:text-3xl">
            Explore Skills
          </h1>

          <p className="mt-2 max-w-3xl text-sm leading-6 text-charcoal-soft sm:text-base">
            Browse skills shared by the SkillBridge community. Search by skill
            or narrow the list using filters.
          </p>
        </div>

        <div className="shrink-0 rounded-xl bg-sage-light px-3 py-2 text-sm font-semibold text-forest">
          {loading
            ? 'Loading skills…'
            : `${results.length} ${
                results.length === 1 ? 'skill' : 'skills'
              } found`}
        </div>
      </div>

      {error && (
        <div className="mt-6">
          <Alert kind="error">{error}</Alert>
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5">
        <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(180px,1fr)_minmax(160px,0.8fr)_auto] lg:items-end">
          <div className="min-w-0">
            <label htmlFor="skill-search" className="label">
              Search skills
            </label>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />

              <input
                id="skill-search"
                type="search"
                className="input-field pl-10"
                placeholder="e.g. Python, Web Development…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
          </div>

          <div className="min-w-0">
            <label htmlFor="skill-category" className="label">
              Category
            </label>

            <select
              id="skill-category"
              className="input-field"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="All">All categories</option>

              {SKILL_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="skill-level" className="label">
              Skill level
            </label>

            <select
              id="skill-level"
              className="input-field"
              value={proficiency}
              onChange={(event) => setProficiency(event.target.value)}
            >
              <option value="All">All levels</option>

              {PROFICIENCY_LEVELS.map((item) => (
                <option key={item} value={item}>
                  {item[0].toUpperCase() + item.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold text-charcoal-soft transition-colors hover:bg-sage-light hover:text-charcoal"
          >
            <X className="h-4 w-4" />
            Clear
          </button>
        </div>

        <div className="mt-4 flex min-w-0 flex-wrap items-center gap-2 border-t border-line pt-4">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-charcoal-soft">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Quick filters
          </span>

          {[
            'All',
            'Programming',
            'Web Development',
            'Artificial Intelligence',
            'Data Science',
            'Graphic Design',
            'Business',
          ].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                category === item
                  ? 'bg-forest text-white'
                  : 'bg-ivory text-charcoal-soft hover:bg-sage-light hover:text-forest'
              }`}
            >
              {item === 'All' ? 'All skills' : item}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 min-w-0">
        {loading && <PageSkeleton />}

        {!loading && results.length === 0 && (
          <div className="card p-8 text-center sm:p-12">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-light text-forest">
              <Search className="h-5 w-5" />
            </span>

            <p className="mt-4 font-semibold text-charcoal">
              No skills found
            </p>

            <p className="mt-1 text-sm text-charcoal-soft">
              Try another keyword or change your filters.
            </p>

            <button
              type="button"
              onClick={clearFilters}
              className="btn-secondary mt-5"
            >
              Clear filters
            </button>
          </div>
        )}

        {!loading && results.length > 0 && (
          <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {results.map((skill) => (
              <button
                key={skill.skillId}
                type="button"
                onClick={() => handleSkillClick(skill)}
                className="card group flex min-w-0 flex-col p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/25 hover:shadow-cardHover focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
              >
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-light text-forest">
                      <Sparkles className="h-5 w-5" />
                    </span>

                    <div className="min-w-0">
                      <h2 className="break-words text-base font-semibold text-charcoal group-hover:text-forest">
                        {skill.name}
                      </h2>

                      <p className="mt-1 break-words text-xs font-medium text-charcoal-soft">
                        {skill.category}
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 text-xs font-semibold text-forest">
                    View
                  </span>
                </div>

                {skill.description && (
                  <p className="mt-4 line-clamp-3 break-words text-sm leading-6 text-charcoal-soft">
                    {skill.description}
                  </p>
                )}

                <div className="mt-auto flex min-w-0 flex-wrap items-center gap-2 pt-5">
                  {skill.levels.map((level) => (
                    <span
                      key={level}
                      className="badge bg-ivory text-charcoal-soft capitalize"
                    >
                      {level}
                    </span>
                  ))}

                  <span className="ml-auto text-xs text-charcoal-muted">
                    {skill.providerCount}{' '}
                    {skill.providerCount === 1 ? 'listing' : 'listings'}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selectedSkill)}
        onClose={() => setSelectedSkill(null)}
        title="Create an account to continue"
      >
        {selectedSkill && (
          <div>
            <p className="text-sm leading-6 text-charcoal-soft">
              You selected{' '}
              <strong className="text-charcoal">
                {selectedSkill.name}
              </strong>
              . Log in or create a free SkillBridge account to view the skill
              providers and connect with them.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Link
                to="/login"
                className="btn-primary w-full"
                onClick={() => setSelectedSkill(null)}
              >
                Log in
              </Link>

              <Link
                to="/register"
                className="btn-secondary w-full"
                onClick={() => setSelectedSkill(null)}
              >
                Create account
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
