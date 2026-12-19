import { Check } from 'lucide-react';

interface ProgressBarProps {
  steps: string[];
  currentStep: number; // 0-indexed
  onStepClick?: (index: number) => void;
}

export function ProgressBar({ steps, currentStep, onStepClick }: ProgressBarProps) {
  const pct = steps.length > 1 ? Math.round((currentStep / (steps.length - 1)) * 100) : 100;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-2 pb-3 text-xs text-slate-600 dark:text-slate-400">
        <span className="font-medium text-slate-900 dark:text-slate-100">
          Step {currentStep + 1} of {steps.length}: {steps[currentStep]}
        </span>
        <span className="font-mono tabular-nums">{pct}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-blue-600 transition-transform duration-200 dark:bg-blue-500"
          style={{ width: '100%', transformOrigin: 'left', transform: `scaleX(${Math.max(0.06, pct / 100)})` }}
        />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {steps.map((label, idx) => {
          const isComplete = idx < currentStep;
          const isActive = idx === currentStep;
          return (
            <button
              key={label}
              type="button"
              onClick={() => onStepClick?.(idx)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                isActive
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                  : isComplete
                  ? 'border-slate-200 bg-white text-slate-900 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
                  : 'border-slate-200/80 bg-transparent text-slate-500 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-900'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[11px] tabular-nums ${
                  isComplete
                    ? 'bg-emerald-600 text-white'
                    : isActive
                    ? 'bg-blue-600 text-white dark:bg-blue-500'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {isComplete ? <Check className="h-3 w-3" /> : idx + 1}
              </span>
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
