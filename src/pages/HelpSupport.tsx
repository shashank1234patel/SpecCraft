import { Link } from 'react-router-dom';
import { DashboardShell } from '../components/DashboardShell';

const STEPS = [
  ['1. Create a project', 'Add your name, goals, user roles, and scope.'],
  ['2. Add requirements', 'List functional, quality, and technical needs.'],
  ['3. Review with AI', 'Spot gaps or rewrite unclear wording.'],
  ['4. Edit your SRS', 'Adjust sections and tables directly.'],
  ['5. Export', 'Download as PDF or DOCX anytime.'],
];

export default function HelpSupport() {
  return (
    <DashboardShell title="Help">
      <div className="space-y-5">
        <section className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-base font-bold text-[#09192F] dark:text-white">How it works</h2>
          <div className="mt-4 divide-y divide-[#EBEAE6] dark:divide-slate-800">
            {STEPS.map(([title, body]) => (
              <div key={title} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-12 sm:gap-4">
                <p className="text-sm font-semibold text-[#09192F] sm:col-span-4 dark:text-white">{title}</p>
                <p className="text-sm text-[#5B6472] sm:col-span-8 dark:text-slate-400">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-base font-bold text-[#09192F] dark:text-white">Storage & AI</h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5B6472] dark:text-slate-400">
            Your projects are stored locally in this browser. Live Gemini AI runs when a server API key is configured; otherwise Offline Template Mode provides local drafts.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5 text-xs font-semibold">
            <Link
              to="/settings"
              className="rounded-full bg-[#09192F] px-4 py-2 text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
            >
              Settings
            </Link>
            <Link
              to="/ai-assistant"
              className="rounded-full border border-[#EBEAE6] bg-white px-4 py-2 text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              AI Assistant
            </Link>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
