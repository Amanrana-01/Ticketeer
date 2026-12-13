import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Shared login / registration screen; `mode` decides which form is shown. */
export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    <div className="grid min-h-[calc(100vh-61px)] lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-plum-900 p-12 text-white lg:flex lg:flex-col lg:justify-end">
        <div className="absolute -top-24 -left-24 size-96 rounded-full bg-brand-500/40 blur-3xl" />
        <div className="absolute right-0 bottom-0 size-80 rounded-full bg-plum-500/50 blur-3xl" />
        <div className="relative">
          <p className="text-sm font-semibold tracking-widest text-brand-100 uppercase">Concerts · Conferences · Sports · Theatre</p>
          <h1 className="mt-4 font-display text-6xl leading-[0.95] font-extrabold">
            Your next
            <br />
            unforgettable night
            <br />
            <span className="text-brand-500">starts here.</span>
          </h1>
          <p className="mt-6 max-w-md text-white/70">Discover live events, pick your seats in seconds and manage every booking in one place.</p>
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-12">
        <form onSubmit={submit} className="w-full max-w-sm">
          <h2 className="font-display text-4xl font-extrabold">{isLogin ? 'Welcome back' : 'Create account'}</h2>
          <p className="mt-2 text-sm text-ink/60">
            {isLogin ? 'Log in to browse and book events.' : 'Sign up to start booking tickets.'}
          </p>

          <div className="mt-8 space-y-4">
            {!isLogin && (
              <div>
                <label className="label" htmlFor="name">Full name</label>
                <input id="name" className="input" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </div>
            )}
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                className="input"
                required
                minLength={isLogin ? undefined : 6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
              />
              {!isLogin && <p className="mt-1 text-xs text-ink/50">At least 6 characters.</p>}
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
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
