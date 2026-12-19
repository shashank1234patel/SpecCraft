import { Copy, Download, FilePenLine, Trash2 } from 'lucide-react';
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
  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <div>
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Version <span className="font-mono tabular-nums">{document.version}</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>{formatShortDate(document.updatedAt)}</span>
          </p>
          <StatusText status={document.status} />
        </div>

        <h3 className="mt-2.5 text-base font-semibold leading-snug text-slate-900 dark:text-slate-50">
          {document.projectName}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{document.title}</p>

        <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">{document.sections.length} sections</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{document.completenessScore}% complete</span>
          <span aria-hidden="true">·</span>
          <span>{document.author}</span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onEdit(document)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            <FilePenLine className="h-3.5 w-3.5" />
            <span>Open & Edit</span>
          </button>
          <button
            type="button"
            onClick={() => onDownload(document)}
            title="Download document"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          {onDuplicate && (
            <button
              type="button"
              onClick={() => onDuplicate(document)}
              aria-label={`Duplicate ${document.projectName}`}
              title="Duplicate"
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(document)}
            aria-label={`Delete ${document.projectName}`}
            title="Delete"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
