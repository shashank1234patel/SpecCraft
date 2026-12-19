import { ArrowRight, FilePlus2, LayoutTemplate, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DashboardShell } from '../components/DashboardShell';
import { DocumentCard } from '../components/DocumentCard';
import { StatCard } from '../components/StatCard';
import { useApp } from '../context/AppContext';
import { exportDocumentToDOCX, exportDocumentToPDF } from '../services/exportService';
import type { SRSDocument } from '../types/srs';

export default function Dashboard() {
  const { user, projects, documents, settings, deleteDocument, duplicateDocument, recordExport, pushToast } =
    useApp();
  const navigate = useNavigate();
  const [docToDelete, setDocToDelete] = useState<SRSDocument | null>(null);

  const draftCount = documents.filter((d) => d.status === 'Draft').length;
  const completedCount = documents.filter((d) => d.status === 'Completed').length;

  const recentDocs = [...documents]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 6);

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
        description: err instanceof Error ? err.message : 'Unable to export document.',
      });
    }
  };

  const firstName = user?.name ? user.name.split(' ')[0] : '';

  return (
    <DashboardShell
      title={firstName ? `Welcome back, ${firstName}` : 'Dashboard'}
      actions={
        <Link
          to="/projects/new"
          className="inline-flex items-center gap-2 rounded-full bg-[#09192F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#132C4E] whitespace-nowrap dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
        >
          <FilePlus2 className="h-4 w-4" />
          <span>New SRS</span>
        </Link>
      }
    >
      {/* Simple stats */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4" aria-label="Workspace statistics">
        <StatCard label="Projects" value={projects.length} />
        <StatCard label="Documents" value={documents.length} />
        <StatCard label="Drafts" value={draftCount} />
        <StatCard label="Completed" value={completedCount} />
      </section>

      {/* Quick actions */}
      <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4" aria-label="Quick actions">
        <Link
          to="/projects/new"
          className="group flex items-center justify-between gap-3 rounded-2xl border border-[#EBEAE6] bg-white p-4 shadow-[0_4px_20px_rgba(9,25,47,0.03)] transition-all hover:border-[#F7CE8A] hover:bg-[#FFF8EB]/50 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-amber-700/60"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FEF0D1] text-[#B45309] dark:bg-amber-950/60 dark:text-amber-300">
              <FilePlus2 className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-[#09192F] dark:text-white">Create New SRS</span>
          </div>
          <ArrowRight className="h-4 w-4 text-[#8C93A0] transition-transform group-hover:translate-x-0.5" />
        </Link>

        <Link
          to="/templates"
          className="group flex items-center justify-between gap-3 rounded-2xl border border-[#EBEAE6] bg-white p-4 shadow-[0_4px_20px_rgba(9,25,47,0.03)] transition-all hover:border-[#D4ECD9] hover:bg-[#F2FBF4]/50 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-emerald-700/60"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E5F6E9] text-[#2B7A3E] dark:bg-emerald-950/60 dark:text-emerald-300">
              <LayoutTemplate className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-[#09192F] dark:text-white">Use a Template</span>
          </div>
          <ArrowRight className="h-4 w-4 text-[#8C93A0] transition-transform group-hover:translate-x-0.5" />
        </Link>

        <Link
          to="/ai-assistant"
          className="group flex items-center justify-between gap-3 rounded-2xl border border-[#EBEAE6] bg-white p-4 shadow-[0_4px_20px_rgba(9,25,47,0.03)] transition-all hover:border-[#09192F]/25 hover:bg-[#F7F7F5] dark:border-slate-800 dark:bg-[#111827] dark:hover:border-slate-600"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3F2EE] text-[#09192F] dark:bg-slate-800 dark:text-slate-200">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-[#09192F] dark:text-white">AI Assistant</span>
          </div>
          <ArrowRight className="h-4 w-4 text-[#8C93A0] transition-transform group-hover:translate-x-0.5" />
        </Link>
      </section>

      {/* Documents */}
      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-[#09192F] dark:text-white">Your Documents</h2>
          {documents.length > 0 && (
            <Link to="/documents" className="text-xs font-semibold text-[#5B6472] hover:text-[#09192F] hover:underline dark:text-slate-400 dark:hover:text-white">
              View all
            </Link>
          )}
        </div>

        {recentDocs.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D7D5CE] bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#111827]">
            <p className="text-base font-semibold text-[#09192F] dark:text-slate-100">No documents yet</p>
            <p className="mt-1 text-sm text-[#5B6472] dark:text-slate-400">
              Start a new project or pick a template.
            </p>
            <Link
              to="/projects/new"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#09192F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
            >
              Create New SRS
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recentDocs.map((doc) => (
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
        )}
      </section>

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
