import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, UserSearch } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import StudentCard from '@/components/StudentCard';
import { PageSkeleton } from '@/components/Spinner';
import EmptyState from '@/components/EmptyState';
import Alert from '@/components/Alert';
import { fetchFeedbackFor, fetchProfiles, fetchStudentSkills, startConversation } from '@/lib/api';
import type { Feedback, Profile, StudentSkill } from '@/types/db';
import { PROFICIENCY_LEVELS, SKILL_CATEGORIES } from '@/types/db';

export default function ExploreStudents() {
  const { profile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [students, setStudents] = useState<Profile[]>([]);
  const [skills, setSkills] = useState<StudentSkill[]>([]);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    query: '',
    category: 'All',
    university: 'All',
    campus: 'All',
    city: 'All',
    proficiency: 'All',
    onlineOnly: false,
    inPersonOnly: false,
  });

  useEffect(() => {
    (async () => {
      try {
        const [studentList, skillList] = await Promise.all([fetchProfiles(), fetchStudentSkills()]);
        setStudents(studentList.filter((s) => s.id !== profile?.id));
        setSkills(skillList);
        const ratingEntries = await Promise.all(
          studentList.map(async (s) => {
            const fb: Feedback[] = await fetchFeedbackFor(s.id);
            const avg = fb.length > 0 ? fb.reduce((sum, f) => sum + f.rating, 0) / fb.length : 0;
            return [s.id, avg] as const;
          }),
        );
        setRatings(Object.fromEntries(ratingEntries));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load students.');
      } finally {
        setLoading(false);
      }
    })();
  }, [profile?.id]);

  const universities = useMemo(
    () => Array.from(new Set(students.map((s) => s.university).filter(Boolean))).sort(),
    [students],
  );
  const campuses = useMemo(() => {
    const source = filters.university === 'All' ? students : students.filter((s) => s.university === filters.university);
    return Array.from(new Set(source.map((s) => s.campus).filter(Boolean))).sort();
  }, [students, filters.university]);
  const cities = useMemo(
    () => Array.from(new Set(students.map((s) => s.city).filter(Boolean))).sort(),
    [students],
  );

  const results = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return students.filter((student) => {
      const theirSkills = skills.filter((s) => s.student_id === student.id);
      const teach = theirSkills.filter((s) => s.skill_type === 'teach');
      const matchesQuery =
        q === '' ||
        theirSkills.some((s) => s.skill?.name.toLowerCase().includes(q)) ||
        student.full_name.toLowerCase().includes(q) ||
        student.university.toLowerCase().includes(q);
      const matchesCategory = filters.category === 'All' || teach.some((s) => s.skill?.category === filters.category);
      const matchesUniversity = filters.university === 'All' || student.university === filters.university;
      const matchesCampus = filters.campus === 'All' || student.campus === filters.campus;
      const matchesCity = filters.city === 'All' || student.city === filters.city;
      const matchesProficiency =
        filters.proficiency === 'All' || teach.some((s) => s.proficiency === filters.proficiency);
      const matchesMode =
        (!filters.onlineOnly && !filters.inPersonOnly) ||
        (filters.onlineOnly && (student.learning_mode === 'online' || student.learning_mode === 'both')) ||
        (filters.inPersonOnly && (student.learning_mode === 'in_person' || student.learning_mode === 'both'));
      return matchesQuery && matchesCategory && matchesUniversity && matchesCampus && matchesCity && matchesProficiency && matchesMode;
    });
  }, [students, skills, filters]);

  const handleMessage = async (studentId: string) => {
    try {
      await startConversation(studentId);
      navigate('/chat', { state: { conversationWith: studentId } });
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not open chat.');
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-charcoal sm:text-3xl">Explore Students</h1>
      <p className="mt-1.5 text-charcoal-soft">Find learning partners by skill, university, campus and city.</p>

      {error && <div className="mt-6"><Alert kind="error">{error}</Alert></div>}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
          <input
            type="search"
            className="input-field pl-11"
            placeholder="Search by skill, student or university..."
            value={filters.query}
            onChange={(e) => setFilters({ ...filters, query: e.target.value })}
          />
        </div>
        <button className="btn-secondary shrink-0" onClick={() => setShowFilters(!showFilters)}>
          <SlidersHorizontal className="h-4 w-4" /> Filters
        </button>
      </div>

      {showFilters && (
        <div className="card mt-4 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="f-cat" className="label">Skill category</label>
            <select id="f-cat" className="input-field" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
              <option>All</option>
              {SKILL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="f-uni" className="label">University</label>
            <select id="f-uni" className="input-field" value={filters.university} onChange={(e) => setFilters({ ...filters, university: e.target.value, campus: 'All' })}>
              <option>All</option>
              {universities.map((u) => <option key={u}>{u}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="f-camp" className="label">Campus</label>
            <select id="f-camp" className="input-field" value={filters.campus} onChange={(e) => setFilters({ ...filters, campus: e.target.value })}>
              <option>All</option>
              {campuses.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="f-city" className="label">City</label>
            <select id="f-city" className="input-field" value={filters.city} onChange={(e) => setFilters({ ...filters, city: e.target.value })}>
              <option>All</option>
              {cities.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="f-prof" className="label">Teaching proficiency</label>
            <select id="f-prof" className="input-field" value={filters.proficiency} onChange={(e) => setFilters({ ...filters, proficiency: e.target.value })}>
              <option>All</option>
              {PROFICIENCY_LEVELS.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}
            </select>
          </div>
          <div className="flex items-end gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-charcoal">
              <input type="checkbox" checked={filters.onlineOnly} onChange={(e) => setFilters({ ...filters, onlineOnly: e.target.checked })} className="h-4 w-4 accent-[#173F35]" />
              Online sessions
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-charcoal">
              <input type="checkbox" checked={filters.inPersonOnly} onChange={(e) => setFilters({ ...filters, inPersonOnly: e.target.checked })} className="h-4 w-4 accent-[#173F35]" />
              In person
            </label>
          </div>
        </div>
      )}

      <p className="mt-6 text-sm text-charcoal-muted">
        {loading ? 'Loading students...' : results.length + ' student' + (results.length !== 1 ? 's' : '') + ' found'}
      </p>

      <div className="mt-4">
        {loading && <PageSkeleton />}
        {!loading && results.length === 0 && (
          <EmptyState
            icon={UserSearch}
            title="No students match your filters"
            description="Try widening your search — remove a filter or search for a different skill."
          />
        )}
        {!loading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((student) => {
              const teach = skills.filter((s) => s.student_id === student.id && s.skill_type === 'teach');
              const learn = skills.filter((s) => s.student_id === student.id && s.skill_type === 'learn');
              return (
                <StudentCard
                  key={student.id}
                  student={student}
                  teachSkills={teach}
                  learnSkills={learn}
                  rating={ratings[student.id]}
                  onMessage={() => handleMessage(student.id)}
                  onRequestSession={() => navigate('/students/' + student.id + '?request=1')}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
