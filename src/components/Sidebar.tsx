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

const MAIN_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects/new', label: 'New SRS', icon: FilePlus2 },
  { to: '/documents', label: 'Documents', icon: FolderOpen },
  { to: '/requirements', label: 'Requirements', icon: ListChecks },
  { to: '/templates', label: 'Templates', icon: LayoutTemplate },
  { to: '/ai-assistant', label: 'AI Assistant', icon: Sparkles },
];

const SECONDARY_NAV = [
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/help', label: 'Help', icon: HelpCircle },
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

  const renderItem = (item: (typeof MAIN_NAV)[number]) => {
    const Icon = item.icon;
    const active =
      location.pathname === item.to ||
      (item.to === '/documents' && location.pathname.startsWith('/documents/'));
    return (
      <Link
        key={item.to}
        to={item.to}
        onClick={onClose}
        className={`flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-medium transition-all whitespace-nowrap ${
          active
            ? 'bg-[#09192F] text-white shadow-sm dark:bg-amber-500 dark:text-[#09192F]'
            : 'text-[#4B5563] hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
        }`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span>{item.label}</span>
      </Link>
    );
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-[#111827]">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-[#EBEAE6] px-5 dark:border-slate-800">
          <Link
            to="/dashboard"
            onClick={onClose}
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#09192F] dark:text-white"
          >
            <img src="/logo.svg" alt="" className="h-7 w-7 rounded-lg" />
            <span>SpecCraft</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-full p-1.5 text-[#5B6472] hover:bg-[#F3F2EE] lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1 p-3" aria-label="Workspace navigation">
          {MAIN_NAV.map(renderItem)}
          <div className="my-3 border-t border-[#EBEAE6] dark:border-slate-800" />
          {SECONDARY_NAV.map(renderItem)}
        </nav>
      </div>

      <div className="border-t border-[#EBEAE6] p-3 dark:border-slate-800">
        {user && (
          <div className="mb-2 flex items-center gap-2.5 rounded-2xl bg-[#F7F7F5] px-3 py-2 dark:bg-slate-800/70">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#09192F] text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#09192F] dark:text-slate-100">{user.name}</p>
              <p className="truncate text-[11px] text-[#5B6472] dark:text-slate-400">{user.role}</p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-sm font-medium text-[#4B5563] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>{user ? 'Logout' : 'Home'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="no-print hidden w-56 shrink-0 border-r border-[#EBEAE6] lg:fixed lg:inset-y-0 lg:left-0 lg:block dark:border-slate-800">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#09192F]/40 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] border-r border-[#EBEAE6] shadow-xl dark:border-slate-800">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
