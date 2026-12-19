import { CheckCircle2 } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120]">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-col justify-center px-6 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
          {submitted ? (
            <div className="text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">Reset flow simulated</h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                In demo mode no actual emails are sent. Return to sign-in to access <strong className="font-medium text-slate-900 dark:text-slate-100">{email}</strong> using any 6+ character password.
              </p>
              <Link
                to="/login"
                className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Back to Login
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Reset password
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Enter your email address to preview the password reset workflow.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Email address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
                <button
                  type="submit"
                  className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                >
                  Send Reset Instructions
                </button>
              </form>

              <p className="mt-6 text-center text-xs text-slate-600 dark:text-slate-400">
                <Link to="/login" className="font-semibold text-blue-600 hover:underline dark:text-blue-400">
                  Back to Login
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
