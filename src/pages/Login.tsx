import { ArrowLeft, Eye, EyeOff, Mail } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ThemeToggle } from '../components/ThemeToggle';
import { useApp } from '../context/AppContext';

const HIGHLIGHTS = [
  'Make your work easier and organized with SpecCraft',
  'Smart technology recommendations built automatically',
  'Edit every section and export to PDF or Word',
];

export default function Login() {
  const { signInWithPassword, loginWithGoogle } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showEmailLogin, setShowEmailLogin] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HIGHLIGHTS.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.trim().length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await signInWithPassword(email, password);
      navigate(from, { replace: true });
    } catch (authError) {
      const message = authError instanceof Error ? authError.message : 'Unable to sign in.';
      setError(
        /invalid login credentials/i.test(message)
          ? 'No account matches this email and password. Create an account or use Forgot Password.'
          : message
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginWithGoogle();
    } catch (authError) {
      const message = authError instanceof Error ? authError.message : 'Unable to sign in with Google.';
      setError(/provider.*not enabled|unsupported provider/i.test(message)
        ? 'Google sign-in is not enabled in Supabase yet. Configure the Google provider in Supabase Auth.'
        : message);
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (showEmailLogin) {
      document.getElementById('login-email')?.focus();
    }
  }, [showEmailLogin]);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#F7F7F5] px-4 py-8 sm:px-6 dark:bg-[#1E293B]">
      {/* Subtle ambient glows matching Home page theme */}
      <div
        aria-hidden="true"
        className="sc-ambient-orb pointer-events-none fixed -top-24 -left-24 h-72 w-72 rounded-full bg-[#FFF0CF]/60 blur-3xl dark:bg-amber-500/10"
      />
      <div
        aria-hidden="true"
        className="sc-ambient-orb pointer-events-none fixed -right-24 -bottom-24 h-72 w-72 rounded-full bg-[#E5F6E9]/60 blur-3xl dark:bg-emerald-500/10"
        style={{ animationDelay: '-5s' }}
      />

      {/* Minimal standalone top bar */}
      <div className="relative z-10 mb-5 flex w-full max-w-5xl items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 font-display text-base font-bold tracking-tight text-[#09192F] transition-opacity hover:opacity-80 dark:text-white"
        >
          <img src="/logo.svg" alt="" className="h-7 w-7 rounded-lg" />
          <span>SpecCraft</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EBEAE6] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#5B6472] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] dark:border-slate-500/75 dark:bg-[#2A374C] dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
          <ThemeToggle />
        </div>
      </div>

      {/* Main Split Login Card (Reference layout + SpecCraft palette + Home illustration) */}
      <main className="sc-animate-rise relative z-10 grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-[28px] border border-[#EBEAE6] bg-white p-4 shadow-[0_12px_40px_rgba(9,25,47,0.06)] md:grid-cols-12 md:p-5 dark:border-slate-600/80 dark:bg-[#2A374C] dark:shadow-[0_18px_45px_rgba(0,0,0,0.3)]">
        {/* LEFT COLUMN: Clean Login Form */}
        <div className="flex flex-col justify-center px-5 py-8 sm:px-10 md:col-span-6 lg:px-12">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#09192F] sm:text-4xl dark:text-white">
            Welcome
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#5B6472] dark:text-slate-300">
            Simplify your planning and create structured SRS documents with SpecCraft.
          </p>

          {error && !showEmailLogin && (
            <p role="alert" className="mt-5 px-2 text-xs font-medium text-red-600 dark:text-red-300">
              {error}
            </p>
          )}

          {showEmailLogin && <form id="email-login-form" onSubmit={handleSubmit} className="sc-login-form-enter mt-8 space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="sr-only">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                autoComplete="email"
                className="h-12 w-full rounded-full border border-[#DCDAD2] bg-white px-5 text-sm text-[#09192F] placeholder:text-[#8C93A0] transition-colors focus:border-[#09192F] focus:outline-none dark:border-slate-500/80 dark:bg-slate-700/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-amber-400"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="sr-only">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  autoComplete="current-password"
                  className="h-12 w-full rounded-full border border-[#DCDAD2] bg-white pr-12 pl-5 text-sm text-[#09192F] placeholder:text-[#8C93A0] transition-colors focus:border-[#09192F] focus:outline-none dark:border-slate-500/80 dark:bg-slate-700/80 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-4 -translate-y-1/2 text-[#8C93A0] transition-colors hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between px-1 pt-0.5 text-xs">
              <label className="flex cursor-pointer items-center gap-2 text-[#5B6472] dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-[#DCDAD2] accent-[#09192F] dark:accent-amber-500"
                />
                <span>Remember me</span>
              </label>

              <Link
                to="/forgot-password"
                className="font-semibold text-[#09192F] hover:text-[#B45309] hover:underline dark:text-amber-300 dark:hover:text-amber-200"
              >
                Forgot Password?
              </Link>
            </div>

            {error && <p role="alert" className="px-2 text-xs font-medium text-red-600 dark:text-red-300">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 h-12 w-full rounded-full bg-[#09192F] px-6 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(9,25,47,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
            >
              {submitting ? 'Signing in…' : 'Login'}
            </button>
          </form>}

          <div className={`${showEmailLogin ? 'mt-7' : 'mt-8'} flex items-center gap-3`}>
            <span className="h-px flex-1 bg-[#DDE2E9] dark:bg-slate-600/80" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8C93A0] dark:text-slate-400">
              {showEmailLogin ? 'Or sign in with' : 'Sign in with'}
            </span>
            <span className="h-px flex-1 bg-[#DDE2E9] dark:bg-slate-600/80" />
          </div>
          <div className="mt-5 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={submitting}
              className="flex h-12 w-full items-center justify-center gap-3 rounded-full border border-[#DCDAD2] bg-white px-5 text-sm font-semibold text-[#09192F] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F7F7F5] hover:shadow-md active:translate-y-0 disabled:opacity-60 dark:border-slate-500/80 dark:bg-slate-700/80 dark:text-white dark:hover:bg-slate-700"
            >
              <svg viewBox="0 0 48 48" aria-hidden="true" className="h-5 w-5">
                <path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
                <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z" />
                <path fill="#4A90E2" d="M12.6 27.7a12 12 0 0 1 0-7.4V15H5.8a20 20 0 0 0 0 17.9l6.8-5.2Z" />
                <path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.8 15l6.8 5.3C14.2 15.6 18.7 12 24 12Z" />
              </svg>
              Continue with Google
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setShowEmailLogin((showing) => !showing);
              }}
              aria-expanded={showEmailLogin}
              aria-controls="email-login-form"
              className="flex h-12 w-full items-center justify-center gap-3 rounded-full bg-[#09192F] px-5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#132C4E] hover:shadow-md active:translate-y-0 dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
            >
              <Mail className="h-6 w-6" />
              {showEmailLogin ? 'Hide email login' : 'Continue with email'}
            </button>
          </div>

          {/* Subtle divider + Create account action */}
          <div className="mt-7 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#EBEAE6] dark:bg-slate-600/80" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8C93A0] dark:text-slate-400">
              New here?
            </span>
            <span className="h-px flex-1 bg-[#EBEAE6] dark:bg-slate-600/80" />
          </div>

          <Link
            to="/signup"
            state={{ from }}
            className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-full border border-[#F7CE8A] bg-[#FFF8EB] px-6 text-sm font-semibold text-[#B45309] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FEF0D1] dark:border-amber-700/60 dark:bg-amber-900/30 dark:text-amber-200 dark:hover:bg-amber-900/45"
          >
            Create an Account
          </Link>
        </div>

        {/* RIGHT COLUMN: Soft Tinted Visual Card with Home Page Illustration */}
        <div className="hidden flex-col items-center justify-between rounded-[22px] border border-[#F7DCAA]/70 bg-[#FFF8EB] p-7 text-center md:col-span-6 md:flex lg:p-9 dark:border-slate-600/70 dark:bg-[#324259]">
          <div className="sc-hero-media-in flex w-full flex-1 items-center justify-center">
            <div className="sc-float-slow w-full max-w-[360px] rounded-2xl border border-[#EBEAE6] bg-white p-3 shadow-[0_10px_30px_rgba(9,25,47,0.06)] transition-transform duration-500 hover:scale-[1.02] dark:border-slate-500/70 dark:bg-[#2A374C]">
              <img
                src="/src/assets/images/hero_srs_documents_1797685995937.jpg"
                alt="Software ideas transforming into structured SRS documents and checklists"
                className="h-auto w-full rounded-xl object-contain mix-blend-multiply select-none dark:mix-blend-normal"
              />
            </div>
          </div>

          <div className="mt-7 w-full">
            {/* Indicator dots matching reference layout */}
            <div className="mb-4 flex items-center justify-center gap-2">
              {HIGHLIGHTS.map((_, idx) => {
                const active = idx === slideIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`Highlight ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      active
                        ? 'w-6 bg-[#09192F] dark:bg-amber-400'
                        : 'w-1.5 bg-[#09192F]/25 hover:bg-[#09192F]/50 dark:bg-slate-400/40'
                    }`}
                  />
                );
              })}
            </div>

            <p
              key={slideIdx}
              className="sc-section-enter mx-auto max-w-xs font-display text-lg font-bold leading-snug text-[#09192F] dark:text-white"
            >
              {HIGHLIGHTS[slideIdx]}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
