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
import { formatRelativeTime } from '../utils/formatDate';

export default function Dashboard() {
  const { user, projects, documents, activities, settings, deleteDocument, duplicateDocument, recordExport, pushToast } =
    useApp();
  const navigate = useNavigate();
  const [docToDelete, setDocToDelete] = useState<SRSDocument | null>(null);

  const draftCount = documents.filter((d) => d.status === 'Draft').length;
  const inProgressCount = documents.filter((d) => d.status === 'In Progress').length;
  const completedCount = documents.filter((d) => d.status === 'Completed').length;

  const recentlyCreated = [...documents]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 3);

  const recentlyEdited = [...documents]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4);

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

  const totalForBar = Math.max(1, documents.length);

  return (
    <DashboardShell
      title={`Welcome back${user?.name ? `, ${user.name.split(' ')[0]}` : ''}! Ready to create your next SRS document?`}
      subtitle="Manage software projects, refine requirements, and export structured specifications."
      actions={
        <Link
          to="/projects/new"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap dark:bg-blue-500 dark:hover:bg-blue-600"
        >
          <FilePlus2 className="h-4 w-4" />
          <span>+ Create New SRS</span>
        </Link>
      }
    >
      {/* KPI row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Workspace statistics">
        <StatCard label="Total Projects" value={projects.length} detail="Saved in this browser" />
        <StatCard label="Total SRS Documents" value={documents.length} detail="Generated specifications" />
        <StatCard label="Draft Documents" value={draftCount} detail={`${inProgressCount} in progress`} />
        <StatCard label="Completed Documents" value={completedCount} detail="Ready for PDF / DOCX export" />
      </section>

      {/* Quick Actions */}
      <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3" aria-label="Quick actions">
        <Link
          to="/projects/new"
          className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
              <FilePlus2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Create New SRS</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">4-step project wizard</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>

        <Link
          to="/templates"
          className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <LayoutTemplate className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Use a Template</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">9 starter software specs</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>

        <Link
          to="/ai-assistant"
          className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-violet-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-violet-500"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Ask AI Assistant</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Analyze ideas & gaps</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>
      </section>

      {/* Recently Created Documents */}
      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Recently Created Documents</h2>
          <Link to="/documents" className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">
            View all documents
          </Link>
        </div>

        {recentlyCreated.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">No SRS documents yet</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Create your first project or pick a template to generate an SRS specification.
            </p>
            <Link
              to="/projects/new"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Create New SRS
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recentlyCreated.map((doc) => (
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

      {/* Bottom 2-column grid: Recently Edited + Document Status & Recent Activity */}
      <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Recently Edited Documents</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 pr-4 font-medium">Project</th>
                  <th className="pb-2.5 pr-4 font-medium">Status</th>
                  <th className="pb-2.5 pr-4 font-medium">Modified</th>
                  <th className="pb-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentlyEdited.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-slate-500">
                      No edited documents yet.
                    </td>
                  </tr>
                ) : (
                  recentlyEdited.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 pr-4">
                        <p className="font-medium text-slate-900 dark:text-slate-100">{doc.projectName}</p>
                        <p className="font-mono text-[11px] text-slate-500 tabular-nums">v{doc.version}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-300">{doc.status}</td>
                      <td className="py-3 pr-4 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {formatRelativeTime(doc.updatedAt)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => navigate(`/documents/${doc.id}`)}
                          className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          {/* Status Distribution */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Document Status</h2>
            <div className="mt-4 space-y-3">
              {[
                { label: 'Completed', count: completedCount, color: 'bg-emerald-600' },
                { label: 'In Progress', count: inProgressCount, color: 'bg-amber-500' },
                { label: 'Draft', count: draftCount, color: 'bg-slate-400 dark:bg-slate-500' },
              ].map((row) => (
                <div key={row.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{row.label}</span>
                    <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">{row.count}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${row.color}`}
                      style={{ width: `${Math.round((row.count / totalForBar) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Recent Activity</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Recorded locally in this workspace session.
            </p>
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {activities.slice(0, 5).map((item) => (
                <li key={item.id} className="py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{item.title}</p>
                    <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                      {formatRelativeTime(item.timestamp)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{item.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(docToDelete)}
        title="Delete SRS document?"
        description={`This will permanently remove "${docToDelete?.projectName || ''}" from your local workspace.`}
        confirmLabel="Delete Document"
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
