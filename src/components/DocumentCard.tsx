import { Copy, Download, FileText, Trash2 } from 'lucide-react';
import type { SRSDocument } from '../types/srs';
import { formatShortDate } from '../utils/formatDate';
import { StatusText } from './StatusText';

interface DocumentCardProps {
  document: SRSDocument;
  onEdit: (doc: SRSDocument) => void;
  onDownload: (doc: SRSDocument) => void;
  onDelete: (doc: SRSDocument) => void;
  onDuplicate?: (doc: SRSDocument) => void;
}

export function DocumentCard({
  document,
  onEdit,
  onDownload,
  onDelete,
  onDuplicate,
}: DocumentCardProps) {
  const rowTone =
    document.status === 'Completed'
      ? 'border-[#D4ECD9] bg-[#F2FBF4] dark:border-emerald-900/50 dark:bg-emerald-950/25'
      : document.status === 'In Progress'
      ? 'border-[#F7CE8A] bg-[#FFF8EB] dark:border-amber-900/50 dark:bg-amber-950/25'
      : 'border-[#EBEAE6] bg-[#F7F7F5] dark:border-slate-800 dark:bg-slate-800/40';

  const iconTone =
    document.status === 'Completed'
      ? 'bg-[#E5F6E9] text-[#2B7A3E] dark:bg-emerald-900/50 dark:text-emerald-300'
      : document.status === 'In Progress'
      ? 'bg-[#FEF0D1] text-[#B45309] dark:bg-amber-900/50 dark:text-amber-300'
      : 'bg-white text-[#5B6472] dark:bg-slate-800 dark:text-slate-300';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[#EBEAE6] bg-white p-4 shadow-[0_4px_20px_rgba(9,25,47,0.03)] transition-all hover:border-[#D7D5CE] dark:border-slate-800 dark:bg-[#111827] dark:hover:border-slate-700">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconTone}`}>
              <FileText className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-[#09192F] dark:text-slate-50">
                {document.projectName}
              </h3>
              <p className="text-xs text-[#5B6472] dark:text-slate-400">
                {formatShortDate(document.updatedAt)} · v{document.version}
              </p>
            </div>
          </div>
          <StatusText status={document.status} />
        </div>

        <div className={`mt-3.5 rounded-xl border px-3.5 py-2.5 ${rowTone}`}>
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#09192F] tabular-nums dark:text-slate-100">
              {document.sections.length} sections
            </span>
            <span className="font-mono text-[#5B6472] tabular-nums dark:text-slate-300">
              {document.completenessScore}%
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-[#09192F] dark:bg-amber-400"
              style={{ width: `${Math.min(100, Math.max(4, document.completenessScore))}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(document)}
            className="inline-flex items-center rounded-full bg-[#09192F] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#132C4E] whitespace-nowrap dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
          >
            Open
          </button>
          <button
            type="button"
            onClick={() => onDownload(document)}
            className="inline-flex items-center gap-1 rounded-full border border-[#EBEAE6] bg-white px-3 py-1.5 text-xs font-medium text-[#09192F] transition-colors hover:bg-[#F3F2EE] whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download</span>
          </button>
        </div>

        <div className="flex items-center gap-0.5">
          {onDuplicate && (
            <button
              type="button"
              onClick={() => onDuplicate(document)}
              aria-label={`Duplicate ${document.projectName}`}
              title="Duplicate"
              className="rounded-full p-1.5 text-[#5B6472] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(document)}
            aria-label={`Delete ${document.projectName}`}
            title="Delete"
            className="rounded-full p-1.5 text-[#5B6472] transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
