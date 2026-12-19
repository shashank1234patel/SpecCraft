import { RotateCcw, Save } from 'lucide-react';
import React, { useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DashboardShell } from '../components/DashboardShell';
import { useApp } from '../context/AppContext';
import type { ExportFormat } from '../types/srs';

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
    <DashboardShell
      title="Settings"
      subtitle="Manage your profile, theme, document defaults, export format, and local workspace preferences."
    >
      <div className="space-y-6">
        {/* Profile Settings */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Profile Settings</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Author information applied to new projects and cover pages. Saved locally in your browser.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Full name
              </label>
              <input
                id="set-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="set-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Email
              </label>
              <input
                id="set-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="set-role" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Role
              </label>
              <input
                id="set-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="set-org" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Organization / University
              </label>
              <input
                id="set-org"
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Profile</span>
          </button>
        </form>

        {/* Appearance & AI Mode */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Appearance</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Choose your preferred workspace theme. Persisted locally.
            </p>
            <div className="mt-4 flex gap-2">
              {(['light', 'dark'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  className={`flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium capitalize transition-colors ${
                    settings.theme === t
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {t} Theme
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">AI Mode</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {serverAIConfigured
                ? 'Live Gemini AI is available via the server API.'
                : 'No server AI key detected; Offline Template Mode provides deterministic samples.'}
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => updateSettings({ aiMode: 'live' })}
                className={`flex-1 rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors ${
                  settings.aiMode === 'live'
                    ? 'border-violet-600 bg-violet-50 text-violet-700 dark:border-violet-500 dark:bg-violet-950/40 dark:text-violet-300'
                    : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Live Gemini AI
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ aiMode: 'demo' })}
                className={`flex-1 rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors ${
                  settings.aiMode === 'demo'
                    ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Offline Template Mode
              </button>
            </div>
          </div>
        </section>

        {/* Document & Export Preferences */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Document & Export Preferences</h2>

          <div className="mt-5 space-y-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Default export format</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Used for one-click Download actions on the dashboard and library.
                </p>
              </div>
              <select
                value={settings.defaultExportFormat}
                onChange={(e) => updateSettings({ defaultExportFormat: e.target.value as ExportFormat })}
                aria-label="Default export format"
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="pdf">PDF Document (.pdf)</option>
                <option value="docx">Word Document (.docx)</option>
              </select>
            </div>

            <div className="divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
              {(
                [
                  ['includeToc', 'Include Table of Contents', 'Generate a numbered contents section in new SRS documents.'],
                  ['includeMissingNotes', 'Highlight empty sections transparently', 'Flag missing sections like Security or NFRs instead of hiding gaps.'],
                  ['autoSaveEnabled', 'Auto-save document edits locally', 'Automatically persist editor changes to LocalStorage.'],
                  ['notifyOnExport', 'Export confirmation toasts', 'Show a confirmation message whenever PDF or DOCX files download.'],
                ] as const
              ).map(([key, label, desc]) => (
                <label key={key} className="flex cursor-pointer items-center justify-between gap-4 py-3.5">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings[key])}
                    onChange={(e) => updateSettings({ [key]: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </label>
              ))}
            </div>
          </div>
        </section>

        {/* Data Management */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Local Workspace Data</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Resetting clears your browser edits and restores the three starter sample specifications.
          </p>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Starter Demo Data</span>
          </button>
        </section>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset local workspace?"
        description="This replaces all projects and saved documents in this browser with the default starter samples."
        confirmLabel="Reset Workspace"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoWorkspace();
          setConfirmReset(false);
        }}
      />
    </DashboardShell>
  );
}
