import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Alert from '@/components/Alert';
import Spinner from '@/components/Spinner';

export default function Login() {
  const { login, resetPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/dashboard';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim() || !password) {
      setError('Please fill in both fields.');
      return;
    }
    setBusy(true);
    const result = await login(email, password);
    setBusy(false);
    if (result.ok) {
      navigate(redirectTo, { replace: true });
    } else {
      setError(result.error ?? 'Login failed.');
    }
  };

  const handleForgot = async () => {
    setError('');
    setInfo('');
    if (!email.trim()) {
      setError('Enter your email above first, then click "Forgot password?".');
      return;
    }
    setBusy(true);
    const result = await resetPassword(email);
    setBusy(false);
    if (result.ok) {
      setInfo('Password reset email sent. Check your inbox to set a new password.');
    } else {
      setError(result.error ?? 'Could not send reset email.');
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-center px-4 py-16 md:px-6 lg:px-8">
      <div className="w-full max-w-md">
        <div className="card p-8">
          <span className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-sage-light">
            <GraduationCap className="h-6 w-6 text-forest" />
          </span>
          <h1 className="text-2xl font-semibold text-charcoal">Welcome back</h1>
          <p className="mt-1.5 text-sm text-charcoal-soft">Log in to continue your skill journey.</p>

          <form onSubmit={handleSubmit} className="mt-7" noValidate>
            {error && <Alert kind="error">{error}</Alert>}
            {info && <Alert kind="success">{info}</Alert>}
            <div className="mb-4">
              <label htmlFor="email" className="label">University email</label>
              <input
                id="email"
                type="email"
                className="input-field"
                placeholder="you@uni.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
            <div className="mb-4">
              <label htmlFor="password" className="label">Password</label>
              <input
                id="password"
                type="password"
                className="input-field"
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
            <button type="button" onClick={handleForgot} className="mb-5 text-sm font-semibold text-forest hover:underline" disabled={busy}>
              Forgot password?
            </button>
            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? <Spinner className="h-4 w-4 border-white/40 border-t-white" /> : 'Log in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-charcoal-soft">
            New to SkillBridge?{' '}
            <Link to="/register" className="font-semibold text-forest hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
