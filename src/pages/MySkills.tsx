import { useEffect, useState } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { Plus, Trash2, BookOpen, GraduationCap, Pencil } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';
import Alert from '@/components/Alert';
import EmptyState from '@/components/EmptyState';
import Spinner from '@/components/Spinner';
import { addStudentSkill, deleteStudentSkill, fetchStudentSkills } from '@/lib/api';
import type { StudentSkill } from '@/types/db';
import { PROFICIENCY_LEVELS, SKILL_CATEGORIES } from '@/types/db';

interface SkillForm {
  name: string;
  category: string;
  proficiency: string;
  description: string;
  experience: string;
}

const emptyForm: SkillForm = { name: '', category: 'Programming', proficiency: 'beginner', description: '', experience: '' };

export default function MySkills() {
  const { profile } = useAuth();
  const toast = useToast();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<SkillForm>({ defaultValues: emptyForm });
  const [teachSkills, setTeachSkills] = useState<StudentSkill[]>([]);
  const [learnSkills, setLearnSkills] = useState<StudentSkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentSkill | null>(null);
  const [deleting, setDeleting] = useState<StudentSkill | null>(null);
  const [kind, setKind] = useState<'teach' | 'learn'>('teach');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    if (!profile) return;
    const all = await fetchStudentSkills(profile.id);
    setTeachSkills(all.filter((s) => s.skill_type === 'teach'));
    setLearnSkills(all.filter((s) => s.skill_type === 'learn'));
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  const openAdd = (k: 'teach' | 'learn') => {
    setKind(k);
    setEditing(null);
    reset(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (ss: StudentSkill) => {
    setKind(ss.skill_type);
    setEditing(ss);
    reset({
      name: ss.skill?.name ?? '',
      category: ss.skill?.category ?? 'Programming',
      proficiency: ss.proficiency,
      description: ss.description,
      experience: ss.experience,
    });
    setModalOpen(true);
  };

  const onSubmit: SubmitHandler<SkillForm> = async (data) => {
    if (!profile) return;
    setBusy(true);
    setError('');
    try {
      if (editing) await deleteStudentSkill(editing.id);
      await addStudentSkill({
        student_id: profile.id,
        skill_name: data.name,
        category: data.category,
        skill_type: kind,
        proficiency: data.proficiency,
        description: data.description,
        experience: data.experience,
      });
      toast('success', '"' + data.name + '" saved to your ' + (kind === 'teach' ? 'teaching' : 'learning') + ' skills.');
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the skill.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteStudentSkill(deleting.id);
      toast('success', '"' + (deleting.skill?.name ?? 'Skill') + '" removed.');
      setDeleting(null);
      await load();
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Could not remove the skill.');
    } finally {
      setBusy(false);
    }
  };

  const renderSection = (title: string, icon: typeof BookOpen, list: StudentSkill[], k: 'teach' | 'learn') => (
    <section className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {(() => { const Icon = icon; return <Icon className="h-5 w-5 shrink-0 text-forest" />; })()}
          <h2 className="text-lg font-semibold text-charcoal">{title}</h2>
        </div>
        <button className="btn-secondary !px-4 !py-2 text-sm" onClick={() => openAdd(k)}>
          <Plus className="h-4 w-4" /> Add
        </button>
      </div>
      {list.length === 0 ? (
        <div className="mt-4">
          <EmptyState icon={icon} title="Nothing here yet" description={'Click "Add" to list your first ' + (k === 'teach' ? 'teaching' : 'learning') + ' skill.'} />
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {list.map((ss) => (
            <div key={ss.id} className="card min-w-0 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-charcoal [overflow-wrap:anywhere]">{ss.skill?.name}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <span className="badge bg-sage-light text-forest">{ss.skill?.category}</span>
                    <span className="badge bg-ivory text-charcoal-soft capitalize">{ss.proficiency}</span>
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => openEdit(ss)} className="rounded-lg p-2 text-charcoal-soft transition-colors hover:bg-sage-light hover:text-forest" aria-label={'Edit ' + ss.skill?.name}>
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button onClick={() => setDeleting(ss)} className="rounded-lg p-2 text-charcoal-soft transition-colors hover:bg-error/10 hover:text-error" aria-label={'Delete ' + ss.skill?.name}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {ss.description && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-charcoal-soft">{ss.description}</p>}
              {ss.experience && <p className="mt-1.5 text-xs text-charcoal-muted">Experience: {ss.experience}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <div>
      <h1 className="text-2xl font-semibold text-charcoal sm:text-3xl">My Skills</h1>
      <p className="mt-1.5 text-charcoal-soft">Manage what you can teach and what you want to learn.</p>

      {loading ? (
        <div className="mt-8 flex justify-center"><Spinner className="h-8 w-8" /></div>
      ) : (
        <>
          {renderSection('Skills I can teach', BookOpen, teachSkills, 'teach')}
          {renderSection('Skills I want to learn', GraduationCap, learnSkills, 'learn')}
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={(editing ? 'Edit ' : 'Add ') + (kind === 'teach' ? 'Teaching Skill' : 'Learning Skill')}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          {error && <Alert kind="error">{error}</Alert>}
          <div className="mb-4">
            <label htmlFor="name" className="label">Skill name</label>
            <input id="name" className="input-field" placeholder="e.g. React & JavaScript" {...register('name', { required: 'Please enter a skill name.' })} />
            {errors.name && <p className="mt-1.5 text-xs font-medium text-error">{errors.name.message}</p>}
          </div>
          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="category" className="label">Category</label>
              <select id="category" className="input-field" {...register('category')}>
                {SKILL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="proficiency" className="label">Proficiency</label>
              <select id="proficiency" className="input-field" {...register('proficiency')}>
                {PROFICIENCY_LEVELS.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div className="mb-4">
            <label htmlFor="description" className="label">Description</label>
            <textarea id="description" rows={3} className="input-field resize-none" placeholder="What can students expect?" {...register('description', { minLength: { value: 10, message: 'Description must be at least 10 characters.' } })} />
            {errors.description && <p className="mt-1.5 text-xs font-medium text-error">{errors.description.message}</p>}
          </div>
          <div className="mb-6">
            <label htmlFor="experience" className="label">Experience (optional)</label>
            <input id="experience" className="input-field" placeholder="e.g. 2 years building web apps" {...register('experience')} />
          </div>
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? <Spinner className="h-4 w-4 border-white/40 border-t-white" /> : editing ? 'Save Changes' : 'Add Skill'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete skill"
        message={'Remove "' + (deleting?.skill?.name ?? 'this skill') + '" from your list? This cannot be undone.'}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
