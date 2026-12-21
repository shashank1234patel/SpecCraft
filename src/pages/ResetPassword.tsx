import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';

export default function ResetPassword() {
  const { completePasswordReset, pushToast } = useApp();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await completePasswordReset(password);
      pushToast({ type: 'success', title: 'Password updated', description: 'Sign in with your new password.' });
      navigate('/login', { replace: true });
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : 'Unable to update your password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] dark:bg-[#1E293B]">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-col justify-center px-6 py-14">
        <div className="rounded-3xl border border-[#EBEAE6] bg-white p-8 shadow-[0_8px_30px_rgba(9,25,47,0.04)] dark:border-slate-600/80 dark:bg-[#2A374C]">
          <h1 className="text-2xl font-bold tracking-tight text-[#09192F] dark:text-white">Set a new password</h1>
          <p className="mt-1.5 text-sm text-[#5B6472] dark:text-slate-400">Choose a password with at least 6 characters.</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
              New password
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm font-normal text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
              />
            </label>
            <label className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
              Confirm new password
              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm font-normal text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
              />
            </label>
            {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-[#09192F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#132C4E] disabled:opacity-60 dark:bg-amber-500 dark:text-[#09192F]"
            >
              {saving ? 'Saving…' : 'Update password'}
            </button>
          </form>
          <p className="mt-6 text-center text-xs text-[#5B6472] dark:text-slate-400">
            <Link to="/login" className="font-semibold text-[#09192F] hover:underline dark:text-amber-300">Back to Login</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
