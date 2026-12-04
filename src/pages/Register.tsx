import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Alert from '@/components/Alert';
import Spinner from '@/components/Spinner';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/dashboard';
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirm: '',
    university: '',
    campus: '',
    city: '',
    degree: '',
    semester: '1',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.fullName.trim()) return setError('Please enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError('Please enter a valid email address.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    if (!form.university.trim()) return setError('Please enter your university.');
    if (!form.city.trim()) return setError('Please enter your city.');
    const sem = parseInt(form.semester, 10);
    if (isNaN(sem) || sem < 1 || sem > 12) return setError('Semester must be between 1 and 12.');
    setBusy(true);
    const result = await register({
      fullName: form.fullName,
      email: form.email,
      password: form.password,
      university: form.university,
      campus: form.campus,
      city: form.city,
      degree: form.degree,
      semester: sem,
    });
    setBusy(false);
    if (result.ok) {
      navigate(redirectTo, { replace: true });
    } else {
      setError(result.error ?? 'Registration failed.');
    }
  };

  const fields: Array<{ id: keyof typeof form; label: string; type?: string; placeholder: string; autoComplete?: string }> = [
    { id: 'fullName', label: 'Full name', placeholder: 'Jane Doe', autoComplete: 'name' },
    { id: 'email', label: 'Email', type: 'email', placeholder: 'you@uni.edu', autoComplete: 'email' },
    { id: 'university', label: 'University', placeholder: 'e.g. National University of Sciences', autoComplete: 'organization' },
    { id: 'campus', label: 'Campus', placeholder: 'e.g. Main Campus' },
    { id: 'city', label: 'City', placeholder: 'e.g. Islamabad' },
    { id: 'degree', label: 'Degree / Program', placeholder: 'e.g. BS Computer Science' },
    { id: 'semester', label: 'Current semester', type: 'number', placeholder: '1' },
    { id: 'password', label: 'Password', type: 'password', placeholder: 'At least 8 characters', autoComplete: 'new-password' },
    { id: 'confirm', label: 'Confirm password', type: 'password', placeholder: 'Repeat your password', autoComplete: 'new-password' },
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-center px-4 py-16 md:px-6 lg:px-8">
      <div className="w-full max-w-lg">
        <div className="card p-8">
          <span className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-sage-light">
            <GraduationCap className="h-6 w-6 text-forest" />
          </span>
          <h1 className="text-2xl font-semibold text-charcoal">Create your account</h1>
          <p className="mt-1.5 text-sm text-charcoal-soft">Join the student skill exchange community.</p>

          <form onSubmit={handleSubmit} className="mt-7" noValidate>
            {error && <Alert kind="error">{error}</Alert>}
            <div className="grid gap-4 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.id} className={f.id === 'fullName' ? 'sm:col-span-2' : ''}>
                  <label htmlFor={f.id} className="label">{f.label}</label>
                  <input
                    id={f.id}
                    type={f.type ?? 'text'}
                    className="input-field"
                    placeholder={f.placeholder}
                    value={form[f.id]}
                    onChange={set(f.id)}
                    autoComplete={f.autoComplete}
                    min={f.id === 'semester' ? 1 : undefined}
                    max={f.id === 'semester' ? 12 : undefined}
                  />
                </div>
              ))}
            </div>
            <button type="submit" className="btn-primary mt-6 w-full" disabled={busy}>
              {busy ? <Spinner className="h-4 w-4 border-white/40 border-t-white" /> : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-charcoal-soft">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-forest hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
