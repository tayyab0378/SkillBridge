
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Alert from '@/components/Alert';
import Spinner from '@/components/Spinner';

export default function ResetPassword() {
  const { passwordRecovery, updatePassword, logout } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);

    const result = await updatePassword(password);

    if (!result.ok) {
      setBusy(false);
      setError(result.error ?? 'Could not update password.');
      return;
    }

    setSuccess('Password updated successfully! Redirecting to login...');

    await logout();
    setBusy(false);

    setTimeout(() => {
      navigate('/login', { replace: true });
    }, 1500);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-center px-4 py-16 md:px-6 lg:px-8">
      <div className="w-full max-w-md">
        <div className="card p-8">
          <span className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-sage-light">
            <GraduationCap className="h-6 w-6 text-forest" />
          </span>

          <h1 className="text-2xl font-semibold text-charcoal">
            Reset your password
          </h1>

          <p className="mt-1.5 text-sm text-charcoal-soft">
            Enter your new password below.
          </p>

          {!passwordRecovery ? (
            <div className="mt-6">
              <Alert kind="error">
                This password reset link is invalid or expired.
                Please request a new reset email.
              </Alert>

              <Link
                to="/login"
                className="mt-5 inline-block font-semibold text-forest hover:underline"
              >
                Back to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-7" noValidate>
              {error && <Alert kind="error">{error}</Alert>}
              {success && <Alert kind="success">{success}</Alert>}

              <div className="mb-4">
                <label htmlFor="password" className="label">
                  New Password
                </label>
                <input
                  id="password"
                  type="password"
                  className="input-field"
                  placeholder="Enter new password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>

              <div className="mb-5">
                <label htmlFor="confirmPassword" className="label">
                  Confirm New Password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  className="input-field"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>

              <button
                type="submit"
                className="btn-primary w-full"
                disabled={busy}
              >
                {busy ? (
                  <Spinner className="h-4 w-4 border-white/40 border-t-white" />
                ) : (
                  'Update Password'
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
