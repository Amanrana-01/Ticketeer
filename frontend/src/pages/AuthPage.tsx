import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AuthHero } from '../components/AuthHero';
import { Icon } from '../components/Icon';

/** Shared login / registration screen; `mode` decides which form is shown. */
export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const isLogin = mode === 'login';

  if (user) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (isLogin) await login(email, password);
      else await register(name, email, password);
      navigate('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-[1.1fr_1fr]">
      <AuthHero />

      <section className="flex items-start justify-center px-5 py-10 sm:items-center sm:px-6 sm:py-14">
        <form
          onSubmit={submit}
          className="w-full max-w-md rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink/5 sm:p-8 lg:bg-transparent lg:p-0 lg:shadow-none lg:ring-0"
        >
          <h2 className="font-display text-3xl font-extrabold sm:text-4xl">{isLogin ? 'Welcome back' : 'Create account'}</h2>
          <p className="mt-2 text-sm text-ink/60">{isLogin ? 'Log in to browse and book events.' : 'Sign up to start booking tickets.'}</p>

          <div className="mt-7 space-y-4">
            {!isLogin && (
              <div>
                <label className="label" htmlFor="name">Full name</label>
                <input id="name" className="input" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </div>
            )}
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" inputMode="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="input pr-16"
                  required
                  minLength={isLogin ? undefined : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg px-2 py-1.5 text-xs font-semibold text-ink/60 hover:bg-ink/5 hover:text-ink"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {!isLogin && <p className="mt-1.5 text-xs text-ink/50">At least 6 characters.</p>}
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <Icon name="alert" className="size-4" />
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary mt-6 w-full py-3" disabled={submitting}>
            {submitting ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}
          </button>

          <p className="mt-6 text-center text-sm text-ink/60">
            {isLogin ? "Don't have an account? " : 'Already registered? '}
            <Link to={isLogin ? '/register' : '/login'} className="font-semibold text-brand-600 hover:underline">
              {isLogin ? 'Sign up' : 'Log in'}
            </Link>
          </p>
        </form>
      </section>
    </div>
  );
}
