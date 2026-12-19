import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  FilePenLine,
  Loader2,
  Plus,
  Redo2,
  Save,
  Sparkles,
  Table as TableIcon,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DashboardShell } from '../components/DashboardShell';
import { StatusText } from '../components/StatusText';
import { useApp } from '../context/AppContext';
import { regenerateSectionWithAI } from '../services/aiService';
import { exportDocumentToDOCX, exportDocumentToPDF } from '../services/exportService';
import type { DocumentStatus, SRSDocument, SRSSection } from '../types/srs';
import { formatDateTime, makeId } from '../utils/formatDate';

export default function DocumentPreviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    documents,
    projects,
    settings,
    saveDocument,
    recordExport,
    pushToast,
  } = useApp();

  const sourceDoc = documents.find((d) => d.id === id) || null;
  const linkedProject = sourceDoc ? projects.find((p) => p.id === sourceDoc.projectId) || null : null;

  const [doc, setDoc] = useState<SRSDocument | null>(sourceDoc ? structuredClone(sourceDoc) : null);
  const [history, setHistory] = useState<SRSDocument[]>([]);
  const [future, setFuture] = useState<SRSDocument[]>([]);
  const [mode, setMode] = useState<'preview' | 'edit'>('edit');
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    sourceDoc?.sections[0]?.id || ''
  );
  const [lastSaved, setLastSaved] = useState<string>(sourceDoc?.updatedAt || '');
  const [aiInstruction, setAiInstruction] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [exporting, setExporting] = useState<'pdf' | 'docx' | null>(null);
  const [sectionToDelete, setSectionToDelete] = useState<SRSSection | null>(null);

  useEffect(() => {
    if (sourceDoc && (!doc || doc.id !== sourceDoc.id)) {
      const cloned = structuredClone(sourceDoc);
      setDoc(cloned);
      setHistory([]);
      setFuture([]);
      setSelectedSectionId(cloned.sections[0]?.id || '');
      setLastSaved(cloned.updatedAt);
    }
  }, [sourceDoc?.id]);

  // Auto-save locally when enabled
  useEffect(() => {
    if (!doc || !settings.autoSaveEnabled) return;
    const timer = window.setTimeout(() => {
      saveDocument(doc, false);
      setLastSaved(new Date().toISOString());
    }, 650);
    return () => window.clearTimeout(timer);
  }, [doc, settings.autoSaveEnabled, saveDocument]);

  if (!doc) {
    return (
      <DashboardShell title="Document not found" subtitle="The requested SRS specification could not be loaded.">
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm text-slate-600 dark:text-slate-400">Return to My Documents to select a saved file.</p>
          <Link
            to="/documents"
            className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Go to My Documents
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const commitChange = (updater: (current: SRSDocument) => SRSDocument) => {
    setHistory((h) => [...h.slice(-19), structuredClone(doc)]);
    setFuture([]);
    setDoc((curr) => (curr ? updater(curr) : curr));
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setFuture((f) => [structuredClone(doc), ...f.slice(0, 19)]);
    setHistory((h) => h.slice(0, -1));
    setDoc(previous);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setHistory((h) => [...h.slice(-19), structuredClone(doc)]);
    setFuture((f) => f.slice(1));
    setDoc(next);
  };

  const renumberSections = (sections: SRSSection[]): SRSSection[] => {
    let counter = 1;
    return sections.map((sec) => {
      if (sec.title === 'Table of Contents') return { ...sec, number: '0' };
      const num = String(counter++);
      return { ...sec, number: num };
    });
  };

  const activeSection = doc.sections.find((s) => s.id === selectedSectionId) || doc.sections[0];

  const updateSectionField = (sectionId: string, field: 'title' | 'content', value: string) => {
    commitChange((curr) => ({
      ...curr,
      sections: curr.sections.map((s) => (s.id === sectionId ? { ...s, [field]: value } : s)),
    }));
  };

  const addNewSection = () => {
    const newSec: SRSSection = {
      id: makeId('sec'),
      number: String(doc.sections.length + 1),
      title: 'Custom Section',
      content: 'Enter section content here.',
      tables: [],
      origin: 'confirmed',
    };
    commitChange((curr) => ({ ...curr, sections: renumberSections([...curr.sections, newSec]) }));
    setSelectedSectionId(newSec.id);
    setMode('edit');
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= doc.sections.length) return;
    commitChange((curr) => {
      const copy = [...curr.sections];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return { ...curr, sections: renumberSections(copy) };
    });
  };

  const removeSection = (sectionId: string) => {
    commitChange((curr) => {
      const next = renumberSections(curr.sections.filter((s) => s.id !== sectionId));
      return { ...curr, sections: next };
    });
    const remaining = doc.sections.filter((s) => s.id !== sectionId);
    setSelectedSectionId(remaining[0]?.id || '');
    setSectionToDelete(null);
  };

  const addTableToSection = (sectionId: string) => {
    commitChange((curr) => ({
      ...curr,
      sections: curr.sections.map((s) =>
        s.id === sectionId
          ? {
              ...s,
              tables: [
                ...s.tables,
                {
                  id: makeId('tbl'),
                  caption: 'Custom Specification Table',
                  headers: ['Item', 'Specification', 'Notes'],
                  rows: [
                    ['Example 1', 'Enter detail', 'Confirmed'],
                    ['Example 2', 'Enter detail', 'Pending review'],
                  ],
                },
              ],
            }
          : s
      ),
    }));
  };

  const updateTableCell = (sectionId: string, tableId: string, rowIdx: number, colIdx: number, val: string) => {
    commitChange((curr) => ({
      ...curr,
      sections: curr.sections.map((s) =>
        s.id !== sectionId
          ? s
          : {
              ...s,
              tables: s.tables.map((t) =>
                t.id !== tableId
                  ? t
                  : {
                      ...t,
                      rows: t.rows.map((r, ri) =>
                        ri !== rowIdx ? r : r.map((c, ci) => (ci === colIdx ? val : c))
                      ),
                    }
              ),
            }
      ),
    }));
  };

  const handleRegenerateSection = async () => {
    if (!activeSection) return;
    setAiBusy(true);
    try {
      const res = await regenerateSectionWithAI(
        activeSection.title,
        activeSection.content,
        aiInstruction,
        linkedProject,
        settings.aiMode
      );
      commitChange((curr) => ({
        ...curr,
        sections: curr.sections.map((s) =>
          s.id === activeSection.id
            ? { ...s, content: res.content, origin: 'ai-suggested' }
            : s
        ),
      }));
      setAiInstruction('');
      pushToast({
        type: 'success',
        title: `Refined "${activeSection.title}"`,
        description: res.source === 'live' ? 'Updated via Gemini AI' : 'Updated via Offline Template Mode',
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'AI regeneration failed',
        description: err instanceof Error ? err.message : 'Unable to regenerate section.',
      });
    } finally {
      setAiBusy(false);
    }
  };

  const handleExportPDF = () => {
    setExporting('pdf');
    try {
      exportDocumentToPDF(doc);
      recordExport(doc, 'pdf');
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'PDF export failed',
        description: err instanceof Error ? err.message : 'Try again.',
      });
    } finally {
      setExporting(null);
    }
  };

  const handleExportDOCX = async () => {
    setExporting('docx');
    try {
      await exportDocumentToDOCX(doc);
      recordExport(doc, 'docx');
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'DOCX export failed',
        description: err instanceof Error ? err.message : 'Try again.',
      });
    } finally {
      setExporting(null);
    }
  };

  const handleManualSave = () => {
    saveDocument(doc, true);
    setLastSaved(new Date().toISOString());
    pushToast({ type: 'success', title: 'Document saved' });
  };

  return (
    <DashboardShell
      title={doc.projectName}
      subtitle={`Version ${doc.version} · Last saved ${formatDateTime(lastSaved)}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg bg-slate-200/70 p-0.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                mode === 'edit'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <FilePenLine className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                mode === 'preview'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview</span>
            </button>
          </div>

          <button
            type="button"
            disabled={history.length === 0}
            onClick={handleUndo}
            title="Undo"
            aria-label="Undo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={handleRedo}
            title="Redo"
            aria-label="Redo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleManualSave}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save</span>
          </button>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting === 'pdf' ? 'Exporting...' : 'PDF'}</span>
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={handleExportDOCX}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting === 'docx' ? 'Exporting...' : 'DOCX'}</span>
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT: Section List */}
        <aside className="no-print lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-2 flex items-center justify-between px-2">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
                Sections ({doc.sections.length})
              </h2>
              <button
                type="button"
                onClick={addNewSection}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>

            <nav className="max-h-[580px] space-y-1 overflow-y-auto">
              {doc.sections.map((sec, idx) => {
                const isSelected = activeSection?.id === sec.id;
                return (
                  <div
                    key={sec.id}
                    className={`group flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-xs transition-colors ${
                      isSelected
                        ? 'bg-blue-50 font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSectionId(sec.id);
                        const el = document.getElementById(`sec-${sec.id}`);
                        if (mode === 'preview' && el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                    >
                      {sec.number !== '0' && (
                        <span className="font-mono text-[11px] opacity-70 tabular-nums">{sec.number}.</span>
                      )}
                      <span className="truncate">{sec.title}</span>
                    </button>

                    <div className="flex shrink-0 items-center opacity-70 group-hover:opacity-100">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSection(idx, -1)}
                        aria-label="Move section up"
                        className="p-0.5 hover:text-slate-900 disabled:opacity-30 dark:hover:text-white"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === doc.sections.length - 1}
                        onClick={() => moveSection(idx, 1)}
                        aria-label="Move section down"
                        className="p-0.5 hover:text-slate-900 disabled:opacity-30 dark:hover:text-white"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* CENTER: Document Editor or Full Preview */}
        <section className="lg:col-span-6">
          {mode === 'edit' && activeSection ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Section {activeSection.number === '0' ? 'Navigation' : activeSection.number} Heading
                  </label>
                  <input
                    type="text"
                    value={activeSection.title}
                    onChange={(e) => updateSectionField(activeSection.id, 'title', e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-base font-semibold text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setSectionToDelete(activeSection)}
                  title="Delete section"
                  aria-label="Delete section"
                  className="mt-5 rounded-lg border border-slate-200 p-2.5 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4">
                <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Section Body</span>
                  <span>
                    {activeSection.origin === 'ai-suggested'
                      ? 'AI-Suggested'
                      : activeSection.origin === 'assumption'
                      ? 'Assumption / Pending Review'
                      : 'Confirmed'}
                  </span>
                </div>
                <textarea
                  rows={12}
                  value={activeSection.content}
                  onChange={(e) => updateSectionField(activeSection.id, 'content', e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              {/* Section Tables */}
              <div className="mt-6 space-y-5">
                {activeSection.tables.map((tbl) => (
                  <div key={tbl.id} className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                    <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {tbl.caption}
                    </div>
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                          {tbl.headers.map((h) => (
                            <th key={h} className="px-2.5 py-2 font-semibold text-slate-700 dark:text-slate-300">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {tbl.rows.map((row, ri) => (
                          <tr key={ri}>
                            {row.map((cell, ci) => (
                              <td key={ci} className="p-1.5 align-top">
                                <textarea
                                  rows={2}
                                  value={cell}
                                  onChange={(e) =>
                                    updateTableCell(activeSection.id, tbl.id, ri, ci, e.target.value)
                                  }
                                  className="w-full min-w-[110px] rounded border border-transparent bg-transparent p-1 text-xs text-slate-700 hover:border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-none dark:text-slate-300 dark:hover:border-slate-700 dark:focus:bg-slate-800"
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => addTableToSection(activeSection.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <TableIcon className="h-3.5 w-3.5" />
                  <span>Add Table</span>
                </button>
              </div>
            </div>
          ) : (
            /* Full Preview Mode */
            <article className="rounded-xl border border-slate-200 bg-white p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              {/* Cover Header */}
              <div className="border-b border-slate-200 pb-8 dark:border-slate-700">
                <p className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
                  Software Requirement Specification
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {doc.projectName}
                </h2>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Version <span className="font-mono">{doc.version}</span>
                  <span className="mx-1.5">·</span>
                  <span>Author: {doc.author}</span>
                  <span className="mx-1.5">·</span>
                  <span>Completeness: {doc.completenessScore}%</span>
                </p>
              </div>

              <div className="mt-8 space-y-10">
                {doc.sections.map((sec) => (
                  <section key={sec.id} id={`sec-${sec.id}`}>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {sec.number === '0' ? sec.title : `${sec.number}. ${sec.title}`}
                    </h3>
                    {sec.isEmptyNote && (
                      <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                        Note: Section needs additional project details before final sign-off.
                      </p>
                    )}
                    <div className="mt-3 space-y-2 text-sm leading-relaxed whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                      {sec.content}
                    </div>

                    {sec.tables.map((tbl) => (
                      <div key={tbl.id} className="mt-5 overflow-x-auto">
                        <p className="mb-2 text-xs font-semibold text-blue-700 dark:text-blue-400">{tbl.caption}</p>
                        <table className="w-full border-collapse border border-slate-200 text-left text-xs dark:border-slate-700">
                          <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800">
                              {tbl.headers.map((h) => (
                                <th
                                  key={h}
                                  className="border border-slate-200 px-3 py-2 font-semibold text-slate-900 dark:border-slate-700 dark:text-white"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {tbl.rows.map((row, ri) => (
                              <tr key={ri}>
                                {row.map((cell, ci) => (
                                  <td
                                    key={ci}
                                    className="border border-slate-200 px-3 py-2 align-top text-slate-700 dark:border-slate-700 dark:text-slate-300"
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </section>
                ))}
              </div>
            </article>
          )}
        </section>

        {/* RIGHT: AI Refinement & Document Metadata */}
        <aside className="no-print space-y-5 lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-white">Document Info</h2>
            <div className="mt-3 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Status</span>
                <StatusText status={doc.status} />
              </div>
              <select
                value={doc.status}
                onChange={(e) => {
                  const status = e.target.value as DocumentStatus;
                  commitChange((curr) => ({ ...curr, status }));
                }}
                aria-label="Update document status"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Draft">Draft</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>

              <div>
                <label className="text-slate-500 dark:text-slate-400">Version</label>
                <input
                  type="text"
                  value={doc.version}
                  onChange={(e) => commitChange((curr) => ({ ...curr, version: e.target.value }))}
                  className="mt-1 h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Readiness</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                  {doc.completenessScore}%
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Auto-save is {settings.autoSaveEnabled ? 'enabled' : 'paused'} (local browser storage).
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-white">Refine Selected Section</h2>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {settings.aiMode === 'live' ? 'Live Gemini AI' : 'Offline Template Mode'}
            </p>
            <textarea
              rows={3}
              value={aiInstruction}
              onChange={(e) => setAiInstruction(e.target.value)}
              placeholder="Optional guidance (e.g., tighten clarity, add acceptance checklist)"
              className="mt-3 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs focus:border-violet-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="button"
              disabled={aiBusy || !activeSection}
              onClick={handleRegenerateSection}
              className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
            >
              {aiBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span>Regenerate Section</span>
            </button>
          </div>

          {doc.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
              <h2 className="text-xs font-semibold text-amber-900 dark:text-amber-300">Open Review Notes</h2>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-amber-800 dark:text-amber-200">
                {doc.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
              {linkedProject && (
                <button
                  type="button"
                  onClick={() => navigate(`/requirements?projectId=${encodeURIComponent(linkedProject.id)}`)}
                  className="mt-3 text-[11px] font-semibold text-amber-900 underline dark:text-amber-200"
                >
                  Open project requirements
                </button>
              )}
            </div>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(sectionToDelete)}
        title="Delete section?"
        description={`Remove "${sectionToDelete?.title || ''}" from this SRS document? You can restore it with Undo.`}
        confirmLabel="Remove Section"
        onCancel={() => setSectionToDelete(null)}
        onConfirm={() => {
          if (sectionToDelete) removeSection(sectionToDelete.id);
        }}
      />
    </DashboardShell>
  );
}
