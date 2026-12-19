import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function Navbar() {
  const { user } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';

  const sectionHref = (hash: string) => (isHome ? hash : `/${hash}`);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
        >
          SpecCraft
        </Link>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
          <Link to="/" className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0 dark:hover:text-white">
            Home
          </Link>
          <a href={sectionHref('#features')} className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0 dark:hover:text-white">
            Features
          </a>
          <a href={sectionHref('#how-it-works')} className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0 dark:hover:text-white">
            How It Works
          </a>
          <a href={sectionHref('#about')} className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0 dark:hover:text-white">
            About
          </a>
          <Link
            to={user ? '/dashboard' : '/login'}
            className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0 dark:hover:text-white"
          >
            {user ? 'Dashboard' : 'Login'}
          </Link>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={user ? '/projects/new' : '/signup'}
            className="hidden rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 md:inline-flex dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            Get Started
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 md:hidden dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-6 py-4 md:hidden dark:border-slate-800 dark:bg-slate-950">
          <nav className="flex flex-col gap-1 text-sm font-medium text-slate-700 dark:text-slate-200">
            <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800">
              Home
            </Link>
            <a href={sectionHref('#features')} onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800">
              Features
            </a>
            <a href={sectionHref('#how-it-works')} onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800">
              How It Works
            </a>
            <a href={sectionHref('#about')} onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800">
              About
            </a>
            <Link to={user ? '/dashboard' : '/login'} onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800">
              {user ? 'Dashboard' : 'Login'}
            </Link>
            <Link
              to={user ? '/projects/new' : '/signup'}
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Get Started
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
