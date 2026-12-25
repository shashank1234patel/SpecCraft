import {
  CalendarDays,
  ChevronRight,
  Copy,
  Download,
  Eye,
  FilePlus2,
  FileText,
  LayoutGrid,
  List,
  Search,
  Trash2,
} from 'lucide-react';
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
  const { documents, documentsLoading, documentsError, reloadDocuments, pendingLocalDocuments, importingDocuments, importLocalDocuments, settings, deleteDocument, duplicateDocument, recordExport, pushToast } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState<'All' | DocumentStatus>('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'title'>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [selectedDocumentId, setSelectedDocumentId] = useState('');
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

  const selectedDocument = filtered.find((doc) => doc.id === selectedDocumentId) || filtered[0] || null;
  const sectionCount = selectedDocument?.sections.length || 0;
  const filledSectionCount = selectedDocument?.sections.filter((section) =>
    section.content.trim().length > 0 || section.tables.length > 0
  ).length || 0;
  const completeness = Math.min(100, Math.max(0, selectedDocument?.completenessScore || 0));
  const ringCircumference = 2 * Math.PI * 34;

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
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#09192F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#132C4E] whitespace-nowrap dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          <span>New SRS</span>
        </Link>
      }
    >
      {!documentsLoading && !documentsError && pendingLocalDocuments > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EBEAE6] bg-white p-4 dark:border-slate-600/80 dark:bg-[#2A374C]">
          <p className="text-xs text-[#5B6472] dark:text-slate-300">
            {pendingLocalDocuments} browser-saved document(s) can be imported to Supabase. Local copies will remain in this browser.
          </p>
          <button type="button" disabled={importingDocuments} onClick={importLocalDocuments}
            className="rounded-xl bg-[#09192F] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-amber-500 dark:text-[#09192F]">
            {importingDocuments ? 'Importing...' : 'Import documents'}
          </button>
        </div>
      )}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#EBEAE6] bg-white p-1 dark:border-slate-600/80 dark:bg-[#2A374C]">
          {(['All', 'Draft', 'In Progress', 'Completed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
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
          <div className="relative flex-1 sm:w-52 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8C93A0]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              aria-label="Search saved documents"
              className="h-9 w-full rounded-xl border border-[#EBEAE6] bg-white pr-3 pl-9 text-xs text-[#09192F] focus:border-[#09192F]/35 focus:outline-none dark:border-slate-500/75 dark:bg-[#2A374C] dark:text-white"
            />
          </div>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest' | 'title')}
            aria-label="Sort documents"
            className="h-9 rounded-xl border border-[#EBEAE6] bg-white px-3 text-xs font-semibold text-[#09192F] focus:border-[#09192F]/35 focus:outline-none dark:border-slate-500/75 dark:bg-[#2A374C] dark:text-slate-200"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="title">A–Z</option>
          </select>

          <div className="flex items-center rounded-xl border border-[#EBEAE6] bg-white p-0.5 dark:border-slate-500/75 dark:bg-[#2A374C]">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`rounded-lg p-1.5 ${
                viewMode === 'list'
                  ? 'bg-[#F3F2EE] text-[#09192F] dark:bg-slate-700 dark:text-white'
                  : 'text-[#8C93A0] hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-lg p-1.5 ${
                viewMode === 'grid'
                  ? 'bg-[#F3F2EE] text-[#09192F] dark:bg-slate-700 dark:text-white'
                  : 'text-[#8C93A0] hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {documentsError && (
        <div role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-900/20 dark:text-amber-200">
          {documentsError}{' '}
          <button type="button" onClick={reloadDocuments} className="font-semibold underline">Retry</button>
        </div>
      )}
      {documentsLoading ? (
        <div role="status" className="rounded-2xl border border-dashed border-[#D7D5CE] bg-white px-6 py-14 text-center dark:border-slate-500/75 dark:bg-[#2A374C]">
          <p className="text-sm text-[#5B6472] dark:text-slate-300">Loading documents...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D7D5CE] bg-white px-6 py-14 text-center dark:border-slate-500/75 dark:bg-[#2A374C]">
          <p className="text-sm font-semibold text-[#09192F] dark:text-white">No documents found</p>
          <p className="mt-1 text-xs text-[#5B6472] dark:text-slate-400">Try clearing your filter or create a new SRS.</p>
        </div>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)]">
          <section className="min-w-0 rounded-[26px] border border-[#E9E5ED] bg-white p-4 shadow-[0_14px_40px_rgba(54,38,72,0.045)] sm:p-5 dark:border-slate-600/80 dark:bg-[#2A374C]" aria-label="Saved documents">
            <div className="mb-4 flex items-center justify-between gap-3 px-1">
              <div>
                <h2 className="text-sm font-bold text-[#161521] dark:text-white">My Documents</h2>
                <p className="mt-1 text-[11px] text-[#8A8792] dark:text-slate-400">{filtered.length} saved {filtered.length === 1 ? 'document' : 'documents'}</p>
              </div>
              <span className="rounded-full bg-[#F2EDF5] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#7C668A] dark:bg-slate-700 dark:text-slate-300">Library</span>
            </div>

            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filtered.map((doc) => (
                  <div key={doc.id} className={`rounded-2xl transition-all ${selectedDocument?.id === doc.id ? 'ring-2 ring-[#D7C9E3] ring-offset-2 dark:ring-offset-[#2A374C]' : ''}`}>
                    <DocumentCard
                      document={doc}
                      onEdit={(d) => navigate(`/documents/${d.id}`)}
                      onPreview={(d) => setSelectedDocumentId(d.id)}
                      onDownload={handleDownload}
                      onDuplicate={(d) => duplicateDocument(d.id)}
                      onDelete={(d) => setDocToDelete(d)}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map((doc) => {
                  const selected = selectedDocument?.id === doc.id;
                  return (
                    <article key={doc.id} className={`group flex items-center gap-2 rounded-2xl border px-3 py-3 transition-all sm:px-3.5 ${selected ? 'border-[#DED2E8] bg-[#F8F4FA] shadow-[0_8px_22px_rgba(69,44,87,0.07)] dark:border-slate-500 dark:bg-slate-700/70' : 'border-[#F0EDF1] bg-white hover:border-[#E1DCE5] hover:bg-[#FCFAFD] dark:border-slate-600/80 dark:bg-[#2A374C] dark:hover:bg-slate-700/40'}`}>
                      <button type="button" onClick={() => setSelectedDocumentId(doc.id)} aria-label={`Preview details for ${doc.projectName}`} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] ${selected ? 'bg-white text-[#866C96] shadow-sm dark:bg-slate-600 dark:text-amber-300' : 'bg-[#F4F0F6] text-[#8A7896] dark:bg-slate-700 dark:text-slate-300'}`}><FileText className="h-[18px] w-[18px]" /></span>
                        <span className="min-w-0 flex-1">
                          <span className="flex min-w-0 flex-wrap items-center gap-2">
                            <span className="max-w-full truncate text-xs font-bold text-[#24212A] dark:text-white">{doc.projectName}</span>
                            <StatusText status={doc.status} />
                          </span>
                          <span className="mt-1 block truncate text-[10px] text-[#908B96] dark:text-slate-400">{doc.author} · Updated {formatShortDate(doc.updatedAt)} · v{doc.version}</span>
                          <span className="mt-2 flex items-center gap-2">
                            <span className="h-1 flex-1 overflow-hidden rounded-full bg-[#EDE9F0] dark:bg-slate-600"><span className="block h-full rounded-full bg-[#B49AC4]" style={{ width: `${Math.min(100, Math.max(4, doc.completenessScore))}%` }} /></span>
                            <span className="text-[9px] font-semibold tabular-nums text-[#8A8490] dark:text-slate-400">{doc.completenessScore}%</span>
                          </span>
                        </span>
                      </button>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button type="button" onClick={() => navigate(`/documents/${doc.id}`)} title="Open document" aria-label={`Open ${doc.projectName}`} className="rounded-lg p-2 text-[#77717D] hover:bg-white hover:text-[#28222D] dark:text-slate-400 dark:hover:bg-slate-600 dark:hover:text-white"><Eye className="h-4 w-4" /></button>
                        <button type="button" onClick={() => handleDownload(doc)} title="Download" aria-label={`Download ${doc.projectName}`} className="rounded-lg p-2 text-[#77717D] hover:bg-white hover:text-[#28222D] dark:text-slate-400 dark:hover:bg-slate-600 dark:hover:text-white"><Download className="h-4 w-4" /></button>
                        <button type="button" onClick={() => duplicateDocument(doc.id)} title="Duplicate" aria-label={`Duplicate ${doc.projectName}`} className="rounded-lg p-2 text-[#77717D] hover:bg-white hover:text-[#28222D] dark:text-slate-400 dark:hover:bg-slate-600 dark:hover:text-white"><Copy className="h-4 w-4" /></button>
                        <button type="button" onClick={() => setDocToDelete(doc)} title="Delete" aria-label={`Delete ${doc.projectName}`} className="rounded-lg p-2 text-[#77717D] hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-900/40 dark:hover:text-red-400"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {selectedDocument && (
            <aside className="min-w-0 overflow-hidden rounded-[26px] border border-[#E9E5ED] bg-white shadow-[0_14px_40px_rgba(54,38,72,0.055)] dark:border-slate-600/80 dark:bg-[#2A374C]" aria-label="Selected document details">
              <div className="flex h-[58px] items-center justify-between border-b border-[#F0EDF1] px-5 dark:border-slate-600/80 sm:px-6">
                <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#B39BC1]" /><span className="text-xs font-bold text-[#2B2630] dark:text-white">Document details</span></div>
                <button type="button" onClick={() => navigate(`/documents/${selectedDocument.id}`)} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[#766282] hover:bg-[#F6F2F8] dark:text-amber-300 dark:hover:bg-slate-700">Open editor <ChevronRight className="h-3.5 w-3.5" /></button>
              </div>
              <div className="max-h-[calc(100vh-250px)] overflow-y-auto p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F5EFF8] text-[#8A7098] dark:bg-slate-700 dark:text-amber-300"><FileText className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#938B99] dark:text-slate-400">SRS Document</p>
                    <h2 className="mt-1 break-words text-xl font-bold leading-tight tracking-[-0.025em] text-[#1D1A22] dark:text-white">{selectedDocument.projectName}</h2>
                    <div className="mt-3 flex flex-wrap items-center gap-2"><StatusText status={selectedDocument.status} /><span className="rounded-full border border-[#EDE8F0] px-2.5 py-1 text-[10px] font-medium text-[#817988] dark:border-slate-500 dark:text-slate-300">Version {selectedDocument.version}</span></div>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#F7F1F7] via-[#F4EFF7] to-[#EDE9F7] px-3.5 py-3 dark:from-slate-700 dark:via-slate-700 dark:to-slate-600">
                  <CalendarDays className="h-4 w-4 shrink-0 text-[#84728E] dark:text-slate-300" />
                  <span className="text-[11px] text-[#5F5865] dark:text-slate-300">Last updated <strong className="ml-1 font-semibold text-[#27232B] dark:text-white">{formatShortDate(selectedDocument.updatedAt)}</strong></span>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                  <div className="flex items-center gap-3 rounded-2xl border border-[#F0EDF1] p-3 dark:border-slate-600/80">
                    <svg className="h-[70px] w-[70px] shrink-0 -rotate-90" viewBox="0 0 80 80" role="img" aria-label={`Document completeness ${completeness}%`}>
                      <circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" strokeWidth="7" className="text-[#F0ECF2] dark:text-slate-600" />
                      <circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeDasharray={ringCircumference} strokeDashoffset={ringCircumference * (1 - completeness / 100)} className="text-[#A98BB9]" />
                    </svg>
                    <div><p className="text-[10px] text-[#8D8792] dark:text-slate-400">Completeness</p><p className="mt-0.5 text-2xl font-bold tracking-tight text-[#27232B] dark:text-white">{completeness}<span className="text-sm text-[#948B9B]">%</span></p><p className="text-[9px] text-[#8D8792] dark:text-slate-400">Current score</p></div>
                  </div>
                  <div className="flex flex-col justify-center rounded-2xl border border-[#F0EDF1] p-3 dark:border-slate-600/80">
                    <p className="text-[10px] text-[#8D8792] dark:text-slate-400">Section coverage</p>
                    <p className="mt-1 text-lg font-bold text-[#27232B] dark:text-white">{filledSectionCount}<span className="ml-1 text-xs font-medium text-[#938B99]">of {sectionCount} sections</span></p>
                    <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-[#F0ECF2] dark:bg-slate-600" role="img" aria-label={`${filledSectionCount} of ${sectionCount} sections contain content`}>
                      <span className="rounded-full bg-[#B69BC5] transition-[width]" style={{ width: `${sectionCount ? (filledSectionCount / sectionCount) * 100 : 0}%` }} />
                    </div>
                    <p className="mt-1.5 text-[9px] text-[#8D8792] dark:text-slate-400">Based on saved section content</p>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-2.5 flex items-center justify-between"><h3 className="text-xs font-bold text-[#302B34] dark:text-white">Document sections</h3><span className="text-[10px] text-[#928B96] dark:text-slate-400">{sectionCount} total</span></div>
                  {sectionCount === 0 ? <p className="rounded-xl bg-[#FAF8FB] px-3 py-3 text-[11px] text-[#817A86] dark:bg-slate-700 dark:text-slate-300">No sections have been added yet.</p> : (
                    <div className="space-y-1.5">
                      {selectedDocument.sections.slice(0, 8).map((section) => {
                        const hasContent = section.content.trim().length > 0 || section.tables.length > 0;
                        return <div key={section.id} className="flex items-center gap-2.5 rounded-xl bg-[#FAF9FB] px-3 py-2 dark:bg-slate-700/70"><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${hasContent ? 'bg-[#A98BB9]' : 'bg-[#D7D2DA]'}`} /><span className="min-w-0 flex-1 truncate text-[10px] font-medium text-[#5E5863] dark:text-slate-200">{section.number} {section.title}</span><span className="text-[9px] text-[#928B96] dark:text-slate-400">{hasContent ? 'Ready' : 'Empty'}</span></div>;
                      })}
                      {sectionCount > 8 && <p className="px-1 pt-1 text-[10px] text-[#928B96] dark:text-slate-400">and {sectionCount - 8} more sections</p>}
                    </div>
                  )}
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-[#F0EDF1] px-3 py-2.5 dark:border-slate-600/80"><p className="text-[9px] uppercase tracking-wide text-[#948D98] dark:text-slate-400">Author</p><p className="mt-1 truncate text-[11px] font-semibold text-[#39343D] dark:text-white">{selectedDocument.author || 'Not set'}</p></div>
                  <div className="rounded-xl border border-[#F0EDF1] px-3 py-2.5 dark:border-slate-600/80"><p className="text-[9px] uppercase tracking-wide text-[#948D98] dark:text-slate-400">Created</p><p className="mt-1 truncate text-[11px] font-semibold text-[#39343D] dark:text-white">{formatShortDate(selectedDocument.createdAt)}</p></div>
                </div>

                <div className="mt-5 flex gap-2 border-t border-[#F0EDF1] pt-4 dark:border-slate-600/80">
                  <button type="button" onClick={() => navigate(`/documents/${selectedDocument.id}`)} className="flex-1 rounded-xl bg-[#18151E] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#34283D] dark:bg-amber-500 dark:text-[#09192F]">Open document</button>
                  <button type="button" onClick={() => handleDownload(selectedDocument)} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E8E2EB] px-4 py-2.5 text-xs font-semibold text-[#50465A] transition-colors hover:bg-[#F8F5FA] dark:border-slate-500 dark:text-slate-200 dark:hover:bg-slate-700"><Download className="h-3.5 w-3.5" /> Export</button>
                </div>
              </div>
            </aside>
          )}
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
