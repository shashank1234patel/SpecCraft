import { Copy, Download, FilePenLine, FilePlus2, LayoutGrid, List, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DashboardShell } from '../components/DashboardShell';
import { DocumentCard } from '../components/DocumentCard';
import { StatusText } from '../components/StatusText';
import { useApp } from '../context/AppContext';
import { exportDocumentToDOCX, exportDocumentToPDF } from '../services/exportService';
import type { DocumentStatus, SRSDocument } from '../types/srs';
import { formatShortDate } from '../utils/formatDate';

export default function MyDocuments() {
  const { documents, settings, deleteDocument, duplicateDocument, recordExport, pushToast } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState<'All' | DocumentStatus>('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'title'>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [docToDelete, setDocToDelete] = useState<SRSDocument | null>(null);

  useEffect(() => {
    const paramQ = searchParams.get('q');
    if (paramQ !== null) setQuery(paramQ);
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = documents.filter((doc) => {
      const matchesStatus = statusFilter === 'All' || doc.status === statusFilter;
      const matchesQ =
        !q ||
        doc.projectName.toLowerCase().includes(q) ||
        doc.title.toLowerCase().includes(q) ||
        doc.author.toLowerCase().includes(q);
      return matchesStatus && matchesQ;
    });

    if (sortOrder === 'oldest') {
      return [...list].sort((a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime());
    }
    if (sortOrder === 'title') {
      return [...list].sort((a, b) => a.projectName.localeCompare(b.projectName));
    }
    return [...list].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [documents, query, sortOrder, statusFilter]);

  const handleDownload = async (doc: SRSDocument) => {
    try {
      if (settings.defaultExportFormat === 'docx') {
        await exportDocumentToDOCX(doc);
        recordExport(doc, 'docx');
      } else {
        exportDocumentToPDF(doc);
        recordExport(doc, 'pdf');
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Unable to export file.',
      });
    }
  };

  return (
    <DashboardShell
      title="Documents"
      actions={
        <Link
          to="/projects/new"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#09192F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] whitespace-nowrap dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          <span>New SRS</span>
        </Link>
      }
    >
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-full border border-[#EBEAE6] bg-white p-1 shadow-[0_2px_10px_rgba(9,25,47,0.025)] dark:border-slate-800 dark:bg-[#111827]">
          {(['All', 'Draft', 'In Progress', 'Completed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                  : 'text-[#5B6472] hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C93A0]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              aria-label="Search saved documents"
              className="h-9 w-full rounded-full border border-[#EBEAE6] bg-white pr-4 pl-10 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:outline-none dark:border-slate-700 dark:bg-[#111827] dark:text-white"
            />
          </div>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest' | 'title')}
            aria-label="Sort documents"
            className="h-9 rounded-full border border-[#EBEAE6] bg-white px-3.5 text-xs font-semibold text-[#09192F] focus:border-[#09192F]/40 focus:outline-none dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="title">A–Z</option>
          </select>

          <div className="flex items-center rounded-full border border-[#EBEAE6] bg-white p-0.5 dark:border-slate-700 dark:bg-[#111827]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-full p-1.5 ${
                viewMode === 'grid'
                  ? 'bg-[#F3F2EE] text-[#09192F] dark:bg-slate-800 dark:text-white'
                  : 'text-[#8C93A0] hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`rounded-full p-1.5 ${
                viewMode === 'list'
                  ? 'bg-[#F3F2EE] text-[#09192F] dark:bg-slate-800 dark:text-white'
                  : 'text-[#8C93A0] hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#D7D5CE] bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#111827]">
          <p className="text-sm font-semibold text-[#09192F] dark:text-white">No documents found</p>
          <p className="mt-1 text-xs text-[#5B6472] dark:text-slate-400">
            Adjust your filter or create a new SRS.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              onEdit={(d) => navigate(`/documents/${d.id}`)}
              onDownload={handleDownload}
              onDuplicate={(d) => duplicateDocument(d.id)}
              onDelete={(d) => setDocToDelete(d)}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#EBEAE6] bg-white shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#EBEAE6] text-xs font-medium text-[#5B6472] dark:border-slate-800 dark:text-slate-400">
                <th className="px-5 py-3 font-medium">Project</th>
                <th className="px-4 py-3 font-medium">Version</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBEAE6] dark:divide-slate-800">
              {filtered.map((doc) => (
                <tr key={doc.id} className="hover:bg-[#F7F7F5]/70 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#09192F] dark:text-white">{doc.projectName}</p>
                    <p className="text-xs text-[#5B6472] dark:text-slate-400">{doc.author}</p>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-[#5B6472] tabular-nums dark:text-slate-300">
                    v{doc.version}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusText status={doc.status} />
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#5B6472] tabular-nums dark:text-slate-400">
                    {formatShortDate(doc.updatedAt)}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => navigate(`/documents/${doc.id}`)}
                        title="Open"
                        className="rounded-full p-1.5 text-[#09192F] hover:bg-[#F3F2EE] dark:text-amber-300 dark:hover:bg-slate-800"
                      >
                        <FilePenLine className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload(doc)}
                        title="Download"
                        className="rounded-full p-1.5 text-[#5B6472] hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateDocument(doc.id)}
                        title="Duplicate"
                        className="rounded-full p-1.5 text-[#5B6472] hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDocToDelete(doc)}
                        title="Delete"
                        className="rounded-full p-1.5 text-[#5B6472] hover:bg-red-50 hover:text-red-600 dark:text-slate-300 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(docToDelete)}
        title="Delete document?"
        description={`Remove "${docToDelete?.projectName || ''}" from your workspace.`}
        confirmLabel="Delete"
        onCancel={() => setDocToDelete(null)}
        onConfirm={() => {
          if (docToDelete) {
            deleteDocument(docToDelete.id);
            setDocToDelete(null);
          }
        }}
      />
    </DashboardShell>
  );
}
