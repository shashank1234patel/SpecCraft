import { Bell, Menu, Plus, Search } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatRelativeTime } from '../utils/formatDate';
import { Sidebar } from './Sidebar';
import { ThemeToggle } from './ThemeToggle';

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({ title, subtitle, actions, children }: DashboardShellProps) {
  const { activities, documents, user } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/documents?q=${encodeURIComponent(q)}` : '/documents');
  };

  const recentAlerts = activities.slice(0, 5);

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#09192F] dark:bg-[#0B1120] dark:text-slate-100">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex min-h-screen flex-col lg:pl-56">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#EBEAE6] bg-white/95 px-4 backdrop-blur-sm sm:px-6 dark:border-slate-800 dark:bg-[#111827]/95">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#EBEAE6] bg-white text-[#09192F] hover:bg-[#F3F2EE] lg:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Menu className="h-4 w-4" />
            </button>

            <form onSubmit={handleSearch} className="relative hidden w-full max-w-xs sm:block">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C93A0]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documents..."
                aria-label="Search documents"
                className="h-9 w-full rounded-full border border-[#EBEAE6] bg-[#F7F7F5] pr-4 pl-10 text-sm text-[#09192F] placeholder:text-[#8C93A0] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
              />
            </form>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/projects/new"
              className="hidden items-center gap-1.5 rounded-full bg-[#09192F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#132C4E] whitespace-nowrap sm:inline-flex dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New SRS</span>
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileOpen(false);
                }}
                aria-label="Recent activity"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#EBEAE6] bg-white text-[#4B5563] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <Bell className="h-4 w-4" />
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[#EBEAE6] bg-white p-3 shadow-[0_12px_32px_rgba(9,25,47,0.08)] dark:border-slate-700 dark:bg-[#111827]">
                  <div className="flex items-center justify-between border-b border-[#EBEAE6] pb-2 dark:border-slate-800">
                    <span className="text-xs font-semibold text-[#09192F] dark:text-slate-100">Updates</span>
                    <span className="font-mono text-[11px] text-[#5B6472] tabular-nums dark:text-slate-400">
                      {documents.length} docs
                    </span>
                  </div>
                  <div className="mt-2 space-y-1">
                    {recentAlerts.length === 0 ? (
                      <p className="py-3 text-center text-xs text-[#5B6472] dark:text-slate-400">No updates yet.</p>
                    ) : (
                      recentAlerts.map((act) => (
                        <div key={act.id} className="rounded-xl px-2.5 py-2 hover:bg-[#F7F7F5] dark:hover:bg-slate-800">
                          <p className="text-xs font-medium text-[#09192F] dark:text-slate-200">{act.title}</p>
                          <p className="mt-0.5 text-[11px] text-[#5B6472] dark:text-slate-400">
                            {formatRelativeTime(act.timestamp)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <ThemeToggle />

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((p) => !p);
                  setNotifOpen(false);
                }}
                aria-label="Account menu"
                className="flex h-9 items-center gap-2 rounded-full border border-[#EBEAE6] bg-white pr-3 pl-1.5 text-xs font-semibold text-[#09192F] transition-colors hover:bg-[#F3F2EE] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#09192F] text-[10px] font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]">
                  {(user?.name || 'U').slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-[96px] truncate md:inline">{user?.name || 'Account'}</span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-44 rounded-2xl border border-[#EBEAE6] bg-white p-1.5 shadow-[0_12px_32px_rgba(9,25,47,0.08)] dark:border-slate-700 dark:bg-[#111827]">
                  <Link
                    to="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-xl px-3 py-2 text-xs font-medium text-[#4B5563] hover:bg-[#F7F7F5] hover:text-[#09192F] dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Settings
                  </Link>
                  <Link
                    to="/help"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-xl px-3 py-2 text-xs font-medium text-[#4B5563] hover:bg-[#F7F7F5] hover:text-[#09192F] dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Help
                  </Link>
                  <Link
                    to="/"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-xl px-3 py-2 text-xs font-medium text-[#4B5563] hover:bg-[#F7F7F5] hover:text-[#09192F] dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Home
                  </Link>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#09192F] dark:text-slate-50">{title}</h1>
              {subtitle && (
                <p className="mt-1 text-sm text-[#5B6472] dark:text-slate-400">{subtitle}</p>
              )}
            </div>
            {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
