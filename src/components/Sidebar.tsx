import {
  FilePlus2,
  FolderOpen,
  HelpCircle,
  LayoutDashboard,
  LayoutTemplate,
  ListChecks,
  LogOut,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects/new', label: 'Create New SRS', icon: FilePlus2 },
  { to: '/requirements', label: 'Requirements', icon: ListChecks },
  { to: '/documents', label: 'My Documents', icon: FolderOpen },
  { to: '/templates', label: 'Templates', icon: LayoutTemplate },
  { to: '/ai-assistant', label: 'AI Assistant', icon: Sparkles },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/help', label: 'Help & Support', icon: HelpCircle },
];

export function Sidebar({
  mobileOpen,
  onClose,
}: {
  mobileOpen: boolean;
  onClose: () => void;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logoutDemo, user } = useApp();

  const handleLogout = () => {
    logoutDemo();
    onClose();
    navigate('/');
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-slate-900">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
          <Link
            to="/dashboard"
            onClick={onClose}
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white"
          >
            <img src="/logo.svg" alt="" className="h-7 w-7 rounded-lg" />
            <span>SpecCraft</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1 p-3" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              location.pathname === item.to ||
              (item.to === '/documents' && location.pathname.startsWith('/documents/'));
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        {user && (
          <div className="mb-2 px-3 py-1.5">
            <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">{user.name}</p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{user.role}</p>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>{user ? 'Logout' : 'Back to Home'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="no-print hidden w-60 shrink-0 border-r border-slate-200 lg:fixed lg:inset-y-0 lg:left-0 lg:block dark:border-slate-800">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] border-r border-slate-200 shadow-xl dark:border-slate-800">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
