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
  const { documents, projects, settings, saveDocument, recordExport, pushToast } = useApp();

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
      <DashboardShell title="Document not found">
        <div className="rounded-3xl border border-dashed border-[#D7D5CE] bg-white p-12 text-center dark:border-slate-700 dark:bg-[#111827]">
          <p className="text-sm text-[#5B6472] dark:text-slate-400">Select a saved document from your library.</p>
          <Link
            to="/documents"
            className="mt-4 inline-flex rounded-full bg-[#09192F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
          >
            Go to Documents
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
      return { ...sec, number: String(counter++) };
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
      title: 'New Section',
      content: 'Write content here.',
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
    commitChange((curr) => ({
      ...curr,
      sections: renumberSections(curr.sections.filter((s) => s.id !== sectionId)),
    }));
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
                  caption: 'New Table',
                  headers: ['Item', 'Detail', 'Notes'],
                  rows: [
                    ['Row 1', 'Enter detail', ''],
                    ['Row 2', 'Enter detail', ''],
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
      pushToast({ type: 'success', title: `Updated "${activeSection.title}"` });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'AI update failed',
        description: err instanceof Error ? err.message : 'Try again.',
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
      pushToast({ type: 'error', title: 'PDF export failed', description: err instanceof Error ? err.message : '' });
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
      pushToast({ type: 'error', title: 'DOCX export failed', description: err instanceof Error ? err.message : '' });
    } finally {
      setExporting(null);
    }
  };

  const handleManualSave = () => {
    saveDocument(doc, true);
    setLastSaved(new Date().toISOString());
    pushToast({ type: 'success', title: 'Saved' });
  };

  return (
    <DashboardShell
      title={doc.projectName}
      subtitle={`v${doc.version} · Saved ${formatDateTime(lastSaved)}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-full border border-[#EBEAE6] bg-white p-0.5 dark:border-slate-700 dark:bg-[#111827]">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${
                mode === 'edit'
                  ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                  : 'text-[#5B6472] dark:text-slate-400'
              }`}
            >
              <FilePenLine className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${
                mode === 'preview'
                  ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                  : 'text-[#5B6472] dark:text-slate-400'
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
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#EBEAE6] bg-white text-[#09192F] disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={handleRedo}
            title="Redo"
            aria-label="Redo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#EBEAE6] bg-white text-[#09192F] disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleManualSave}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EBEAE6] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save</span>
          </button>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#09192F] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#132C4E] whitespace-nowrap dark:bg-amber-500 dark:text-[#09192F]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting === 'pdf' ? '...' : 'PDF'}</span>
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={handleExportDOCX}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EBEAE6] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting === 'docx' ? '...' : 'DOCX'}</span>
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT: Sections */}
        <aside className="no-print lg:col-span-3">
          <div className="rounded-2xl border border-[#EBEAE6] bg-white p-3 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
            <div className="mb-2 flex items-center justify-between px-2">
              <h2 className="text-xs font-bold text-[#09192F] dark:text-white">
                Sections ({doc.sections.length})
              </h2>
              <button
                type="button"
                onClick={addNewSection}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] hover:underline dark:text-amber-400"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>

            <nav className="max-h-[560px] space-y-0.5 overflow-y-auto">
              {doc.sections.map((sec, idx) => {
                const isSelected = activeSection?.id === sec.id;
                return (
                  <div
                    key={sec.id}
                    className={`group flex items-center justify-between gap-1 rounded-xl px-2.5 py-1.5 text-xs transition-colors ${
                      isSelected
                        ? 'bg-[#FFF8EB] font-semibold text-[#09192F] ring-1 ring-[#F7CE8A] dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-800/60'
                        : 'text-[#5B6472] hover:bg-[#F7F7F5] dark:text-slate-300 dark:hover:bg-slate-800'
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
                        <span className="font-mono text-[11px] opacity-60 tabular-nums">{sec.number}.</span>
                      )}
                      <span className="truncate">{sec.title}</span>
                    </button>

                    <div className="flex shrink-0 items-center opacity-60 group-hover:opacity-100">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSection(idx, -1)}
                        aria-label="Move up"
                        className="p-0.5 hover:text-[#09192F] disabled:opacity-30 dark:hover:text-white"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === doc.sections.length - 1}
                        onClick={() => moveSection(idx, 1)}
                        aria-label="Move down"
                        className="p-0.5 hover:text-[#09192F] disabled:opacity-30 dark:hover:text-white"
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

        {/* CENTER: Editor or Preview */}
        <section className="lg:col-span-6">
          {mode === 'edit' && activeSection ? (
            <div className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex items-start justify-between gap-3">
                <input
                  type="text"
                  value={activeSection.title}
                  onChange={(e) => updateSectionField(activeSection.id, 'title', e.target.value)}
                  aria-label="Section heading"
                  className="h-11 flex-1 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-base font-bold text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setSectionToDelete(activeSection)}
                  title="Delete section"
                  aria-label="Delete section"
                  className="rounded-full border border-[#EBEAE6] p-2.5 text-[#8C93A0] hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <textarea
                rows={12}
                value={activeSection.content}
                onChange={(e) => updateSectionField(activeSection.id, 'content', e.target.value)}
                aria-label="Section content"
                className="mt-4 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-4 text-sm leading-relaxed text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />

              <div className="mt-5 space-y-4">
                {activeSection.tables.map((tbl) => (
                  <div key={tbl.id} className="overflow-x-auto rounded-2xl border border-[#EBEAE6] dark:border-slate-700">
                    <div className="border-b border-[#EBEAE6] bg-[#F7F7F5] px-3.5 py-2 text-xs font-semibold text-[#09192F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {tbl.caption}
                    </div>
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#EBEAE6] bg-white dark:border-slate-700 dark:bg-[#111827]">
                          {tbl.headers.map((h) => (
                            <th key={h} className="px-2.5 py-2 font-semibold text-[#5B6472] dark:text-slate-300">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EBEAE6] dark:divide-slate-800">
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
                                  className="w-full min-w-[100px] rounded-lg border border-transparent bg-transparent p-1.5 text-xs text-[#09192F] hover:border-[#EBEAE6] focus:border-[#09192F]/30 focus:bg-white focus:outline-none dark:text-slate-300 dark:hover:border-slate-700 dark:focus:bg-slate-800"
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
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#EBEAE6] px-3.5 py-1.5 text-xs font-medium text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <TableIcon className="h-3.5 w-3.5" />
                  <span>Add Table</span>
                </button>
              </div>
            </div>
          ) : (
            <article className="rounded-3xl border border-[#EBEAE6] bg-white p-8 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
              <div className="border-b border-[#EBEAE6] pb-6 dark:border-slate-700">
                <p className="text-xs font-semibold text-[#B45309] dark:text-amber-400">
                  Software Requirement Specification
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#09192F] dark:text-white">
                  {doc.projectName}
                </h2>
                <p className="mt-2 text-xs text-[#5B6472] dark:text-slate-400">
                  v{doc.version} · {doc.author} · {doc.completenessScore}%
                </p>
              </div>

              <div className="mt-7 space-y-8">
                {doc.sections.map((sec) => (
                  <section key={sec.id} id={`sec-${sec.id}`}>
                    <h3 className="font-display text-lg font-bold text-[#09192F] dark:text-white">
                      {sec.number === '0' ? sec.title : `${sec.number}. ${sec.title}`}
                    </h3>
                    <div className="mt-2.5 text-sm leading-relaxed whitespace-pre-wrap text-[#4B5563] dark:text-slate-300">
                      {sec.content}
                    </div>

                    {sec.tables.map((tbl) => (
                      <div key={tbl.id} className="mt-4 overflow-x-auto">
                        <p className="mb-1.5 text-xs font-semibold text-[#09192F] dark:text-amber-300">{tbl.caption}</p>
                        <table className="w-full border-collapse border border-[#EBEAE6] text-left text-xs dark:border-slate-700">
                          <thead>
                            <tr className="bg-[#F7F7F5] dark:bg-slate-800">
                              {tbl.headers.map((h) => (
                                <th
                                  key={h}
                                  className="border border-[#EBEAE6] px-3 py-2 font-semibold text-[#09192F] dark:border-slate-700 dark:text-white"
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
                                    className="border border-[#EBEAE6] px-3 py-2 align-top text-[#4B5563] dark:border-slate-700 dark:text-slate-300"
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

        {/* RIGHT: Info & AI */}
        <aside className="no-print space-y-4 lg:col-span-3">
          <div className="rounded-2xl border border-[#EBEAE6] bg-white p-4 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="text-xs font-bold text-[#09192F] dark:text-white">Details</h2>
            <div className="mt-3 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#5B6472] dark:text-slate-400">Status</span>
                <StatusText status={doc.status} />
              </div>
              <select
                value={doc.status}
                onChange={(e) => commitChange((curr) => ({ ...curr, status: e.target.value as DocumentStatus }))}
                aria-label="Update document status"
                className="h-9 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3 text-xs font-semibold text-[#09192F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Draft">Draft</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>

              <div>
                <label className="text-[#5B6472] dark:text-slate-400">Version</label>
                <input
                  type="text"
                  value={doc.version}
                  onChange={(e) => commitChange((curr) => ({ ...curr, version: e.target.value }))}
                  className="mt-1 h-9 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-between border-t border-[#EBEAE6] pt-2.5 dark:border-slate-800">
                <span className="text-[#5B6472] dark:text-slate-400">Complete</span>
                <span className="font-mono font-bold text-[#09192F] tabular-nums dark:text-white">
                  {doc.completenessScore}%
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#EBEAE6] bg-white p-4 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="text-xs font-bold text-[#09192F] dark:text-white">AI Rewrite</h2>
            <textarea
              rows={3}
              value={aiInstruction}
              onChange={(e) => setAiInstruction(e.target.value)}
              placeholder="e.g., Make it clearer"
              className="mt-2.5 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-2.5 text-xs focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="button"
              disabled={aiBusy || !activeSection}
              onClick={handleRegenerateSection}
              className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#09192F] px-3 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] disabled:opacity-50 dark:bg-amber-500 dark:text-[#09192F]"
            >
              {aiBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span>Rewrite Section</span>
            </button>
          </div>

          {doc.warnings.length > 0 && linkedProject && (
            <div className="rounded-2xl border border-[#F7CE8A] bg-[#FFF8EB] p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
              <h2 className="text-xs font-bold text-[#B45309] dark:text-amber-300">Notes</h2>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] text-[#92400E] dark:text-amber-200">
                {doc.warnings.slice(0, 3).map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => navigate(`/requirements?projectId=${encodeURIComponent(linkedProject.id)}`)}
                className="mt-2.5 text-[11px] font-semibold text-[#B45309] underline dark:text-amber-200"
              >
                Open requirements
              </button>
            </div>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(sectionToDelete)}
        title="Delete section?"
        description={`Remove "${sectionToDelete?.title || ''}"? You can undo this.`}
        confirmLabel="Remove"
        onCancel={() => setSectionToDelete(null)}
        onConfirm={() => {
          if (sectionToDelete) removeSection(sectionToDelete.id);
        }}
      />
    </DashboardShell>
  );
}
