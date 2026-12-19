import { Eye, EyeOff } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';

export default function Login() {
  const { loginDemo } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/dashboard';
  const [email, setEmail] = useState('alex.morgan@speccraft.demo');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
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
    const inferredName = email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    loginDemo({ email: email.trim(), name: inferredName });
    navigate(from, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] dark:bg-[#0B1120]">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-col justify-center px-6 py-14">
        <div className="sc-animate-rise rounded-3xl border border-[#EBEAE6] bg-white p-8 shadow-[0_8px_30px_rgba(9,25,47,0.04)] dark:border-slate-800 dark:bg-[#111827]">
          <h1 className="text-2xl font-bold tracking-tight text-[#09192F] dark:text-white">
            Log in
          </h1>
          <p className="mt-1.5 text-sm text-[#5B6472] dark:text-slate-400">
            Demo workspace saved locally in your browser.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-medium text-[#5B6472] hover:text-[#09192F] hover:underline dark:text-slate-400 dark:hover:text-white">
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="6+ characters"
                  className="h-11 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] pr-10 pl-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#8C93A0] hover:text-[#09192F] dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#5B6472] dark:text-slate-400">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded border-[#EBEAE6] accent-[#09192F]"
              />
              <span>Remember me</span>
            </label>

            {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}

            <button
              type="submit"
              className="w-full rounded-full bg-[#09192F] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
            >
              Sign in
            </button>
          </form>

          <div className="mt-6 border-t border-[#EBEAE6] pt-5 dark:border-slate-800">
            <p className="mb-3 text-center text-xs text-[#5B6472] dark:text-slate-400">
              New to SpecCraft?
            </p>
            <Link
              to="/signup"
              state={{ from }}
              className="inline-flex w-full items-center justify-center rounded-full bg-[#FFF8EB] px-4 py-2.5 text-sm font-semibold text-[#B45309] ring-1 ring-[#F7CE8A] transition-colors hover:bg-[#FEF0D1] dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-700/60"
            >
              Get Started
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
