import { Link } from 'react-router-dom';
import { DashboardShell } from '../components/DashboardShell';

const WORKFLOW = [
  ['1. Create a Project', 'Open Create New SRS or load a template to capture project name, objectives, user roles, and scope boundaries.'],
  ['2. Define Requirements', 'Add structured Functional (FR-XXX), Non-Functional (NFR-XXX), Technical, System, and Interface requirements.'],
  ['3. Analyze with SpecCraft AI', 'Run the Idea Analyzer, Requirement Improver, or Completeness Review to spot vague wording or missing security controls.'],
  ['4. Generate & Edit SRS', 'Compile a 16-section document, edit text or tables directly, reorder sections, and use Undo/Redo safely.'],
  ['5. Export PDF or DOCX', 'Download a print-ready multi-page PDF or an editable Microsoft Word DOCX file with cover page and headers.'],
];

export default function HelpSupport() {
  return (
    <DashboardShell
      title="Help & Support"
      subtitle="Learn how to get the highest-quality Software Requirement Specifications from SpecCraft."
    >
      <div className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Recommended Workflow</h2>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {WORKFLOW.map(([title, body]) => (
              <div key={title} className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                <p className="text-sm font-semibold text-slate-900 sm:col-span-4 dark:text-white">{title}</p>
                <p className="text-sm text-slate-600 sm:col-span-8 dark:text-slate-400">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Tips for Clear Requirements</h2>
            <ul className="mt-3 list-disc space-y-2 pl-4 text-sm text-slate-600 dark:text-slate-400">
              <li>Use testable normative wording: "The system shall..."</li>
              <li>Replace subjective adjectives like "fast" or "easy" with measurable numbers (e.g., "&lt; 500 ms response").</li>
              <li>Always record an expected result and failure behavior for every High-priority requirement.</li>
              <li>List out-of-scope features explicitly to avoid scope drift during implementation.</li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Demo vs. Live Mode</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Authentication and document storage in this release operate locally inside your browser (LocalStorage) so you can start immediately without a database. When a Gemini API key is configured on the server, SpecCraft AI runs live analysis through a backend proxy; otherwise Offline Template Mode provides clearly labeled deterministic drafts.
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold">
              <Link to="/settings" className="text-blue-600 hover:underline dark:text-blue-400">
                Manage AI & Export Settings
              </Link>
              <Link to="/ai-assistant" className="text-violet-600 hover:underline dark:text-violet-400">
                Open SpecCraft AI
              </Link>
            </div>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
