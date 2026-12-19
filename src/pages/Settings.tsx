import { RotateCcw, Save } from 'lucide-react';
import React, { useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DashboardShell } from '../components/DashboardShell';
import { useApp } from '../context/AppContext';
import type { ExportFormat } from '../types/srs';

const INPUT_CLS =
  'mt-1.5 h-10 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white';

export default function Settings() {
  const {
    user,
    settings,
    serverAIConfigured,
    updateProfile,
    setTheme,
    updateSettings,
    resetDemoWorkspace,
    pushToast,
  } = useApp();

  const [name, setName] = useState(user?.name || 'Alex Morgan');
  const [email, setEmail] = useState(user?.email || 'alex.morgan@speccraft.demo');
  const [role, setRole] = useState(user?.role || 'Software Architect');
  const [organization, setOrganization] = useState(user?.organization || 'Northwind Engineering');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      pushToast({ type: 'error', title: 'Name is required.' });
      return;
    }
    updateProfile({
      name: name.trim(),
      email: email.trim(),
      role: role.trim(),
      organization: organization.trim(),
    });
  };

  return (
    <DashboardShell title="Settings">
      <div className="space-y-5">
        <form
          onSubmit={handleSaveProfile}
          className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]"
        >
          <h2 className="text-base font-bold text-[#09192F] dark:text-white">Profile</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-name" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                Name
              </label>
              <input id="set-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className={INPUT_CLS} />
            </div>
            <div>
              <label htmlFor="set-email" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                Email
              </label>
              <input id="set-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT_CLS} />
            </div>
            <div>
              <label htmlFor="set-role" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                Role
              </label>
              <input id="set-role" type="text" value={role} onChange={(e) => setRole(e.target.value)} className={INPUT_CLS} />
            </div>
            <div>
              <label htmlFor="set-org" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                Organization
              </label>
              <input id="set-org" type="text" value={organization} onChange={(e) => setOrganization(e.target.value)} className={INPUT_CLS} />
            </div>
          </div>

          <button
            type="submit"
            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#09192F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save</span>
          </button>
        </form>

        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="text-base font-bold text-[#09192F] dark:text-white">Theme</h2>
            <div className="mt-4 flex gap-2">
              {(['light', 'dark'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold capitalize transition-colors ${
                    settings.theme === t
                      ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                      : 'border border-[#EBEAE6] bg-[#F7F7F5] text-[#5B6472] hover:text-[#09192F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="text-base font-bold text-[#09192F] dark:text-white">AI Mode</h2>
            <p className="mt-1 text-xs text-[#5B6472] dark:text-slate-400">
              {serverAIConfigured ? 'Live Gemini AI available.' : 'Offline mode recommended.'}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => updateSettings({ aiMode: 'live' })}
                className={`flex-1 rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                  settings.aiMode === 'live'
                    ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                    : 'border border-[#EBEAE6] bg-[#F7F7F5] text-[#5B6472] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Live AI
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ aiMode: 'demo' })}
                className={`flex-1 rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                  settings.aiMode === 'demo'
                    ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                    : 'border border-[#EBEAE6] bg-[#F7F7F5] text-[#5B6472] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Offline
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-base font-bold text-[#09192F] dark:text-white">Preferences</h2>

          <div className="mt-4 space-y-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <p className="text-sm font-medium text-[#09192F] dark:text-slate-100">Default export</p>
              <select
                value={settings.defaultExportFormat}
                onChange={(e) => updateSettings({ defaultExportFormat: e.target.value as ExportFormat })}
                aria-label="Default export format"
                className="h-9 rounded-full border border-[#EBEAE6] bg-[#F7F7F5] px-4 text-xs font-semibold text-[#09192F] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="pdf">PDF (.pdf)</option>
                <option value="docx">Word (.docx)</option>
              </select>
            </div>

            <div className="divide-y divide-[#EBEAE6] border-t border-[#EBEAE6] dark:divide-slate-800 dark:border-slate-800">
              {(
                [
                  ['includeToc', 'Include Table of Contents'],
                  ['includeMissingNotes', 'Highlight empty sections'],
                  ['autoSaveEnabled', 'Auto-save changes'],
                  ['notifyOnExport', 'Export notifications'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex cursor-pointer items-center justify-between gap-4 py-3.5">
                  <span className="text-sm text-[#09192F] dark:text-slate-100">{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings[key])}
                    onChange={(e) => updateSettings({ [key]: e.target.checked })}
                    className="h-4 w-4 rounded border-[#EBEAE6] accent-[#09192F]"
                  />
                </label>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-base font-bold text-[#09192F] dark:text-white">Workspace Data</h2>
          <p className="mt-1 text-xs text-[#5B6472] dark:text-slate-400">
            Clear your browser data and restore starter samples.
          </p>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Data</span>
          </button>
        </section>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset workspace?"
        description="This replaces your saved documents with starter samples."
        confirmLabel="Reset"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoWorkspace();
          setConfirmReset(false);
        }}
      />
    </DashboardShell>
  );
}
