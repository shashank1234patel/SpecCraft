import { AlertTriangle, CheckCircle2, Circle, RefreshCw } from 'lucide-react';
import type {
  ProjectAnalysisProgress,
  ProjectAnalysisSection,
} from '../services/aiService';

const SECTION_LABELS: Record<ProjectAnalysisSection, string> = {
  overview: 'Project overview and user roles',
  requirements: 'Functional and non-functional requirements',
  architecture: 'Architecture, security, and technology stack',
};

interface AnalysisProgressProps {
  progress: ProjectAnalysisProgress;
  onRetry?: (section: ProjectAnalysisSection) => void;
  retryingSection?: ProjectAnalysisSection | null;
}

export function AnalysisProgress({ progress, onRetry, retryingSection = null }: AnalysisProgressProps) {
  return (
    <section
      aria-label="Project analysis progress"
      aria-live="polite"
      className="rounded-2xl border border-[#EBEAE6] bg-white p-4 dark:border-slate-600/80 dark:bg-[#2A374C]"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-[#09192F] dark:text-white">Analysis progress</h3>
        {retryingSection && (
          <span className="text-[11px] text-[#5B6472] dark:text-slate-400">Retrying section…</span>
        )}
      </div>
      <div className="space-y-2">
        {(Object.keys(SECTION_LABELS) as ProjectAnalysisSection[]).map((section) => {
          const item = progress[section];
          const label = SECTION_LABELS[section];
          const statusText = {
            pending: 'Pending',
            generating: 'Generating',
            completed: 'Completed',
            failed: 'Failed',
          }[item.status];
          const tone = {
            pending: 'border-[#EBEAE6] bg-[#F7F7F5] text-[#5B6472]',
            generating: 'border-[#F7CE8A] bg-[#FFF8EB] text-[#09192F]',
            completed: 'border-[#D4ECD9] bg-[#F2FBF4] text-[#2B7A3E]',
            failed: 'border-red-200 bg-red-50 text-red-700',
          }[item.status];

          return (
            <div key={section} className={`rounded-xl border px-3 py-2.5 ${tone}`}>
              <div className="flex items-center gap-2">
                {item.status === 'completed' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : item.status === 'generating' ? (
                  <RefreshCw className="h-4 w-4 shrink-0 animate-spin" />
                ) : item.status === 'failed' ? (
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0" />
                )}
                <span className="min-w-0 flex-1 text-xs font-semibold">{label}</span>
                <span className="text-[10px] font-semibold uppercase tracking-wide">{statusText}</span>
                {item.status === 'failed' && onRetry && (
                  <button
                    type="button"
                    onClick={() => onRetry(section)}
                    disabled={retryingSection !== null}
                    className="rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Retry
                  </button>
                )}
              </div>
              {item.status === 'failed' && item.error && (
                <p className="ml-6 mt-1 break-words text-[11px] text-red-600">{item.error}</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
