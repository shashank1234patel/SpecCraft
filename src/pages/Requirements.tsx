import { ArrowRight, Edit3, FileText, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DashboardShell } from '../components/DashboardShell';
import { useApp } from '../context/AppContext';
import type {
  FunctionalRequirement,
  NonFunctionalRequirement,
  PriorityLevel,
  ProjectData,
} from '../types/srs';
import { validateProjectRequirements } from '../utils/validateRequirements';

const NFR_CATEGORIES = [
  'Performance',
  'Security',
  'Reliability',
  'Scalability',
  'Usability',
  'Maintainability',
  'Availability',
  'Compatibility',
];

type TabKey = 'functional' | 'nonfunctional' | 'technical' | 'system' | 'interfaces';

export default function Requirements() {
  const {
    projects,
    activeProject,
    setActiveProjectId,
    upsertProject,
    generateDocumentFromProject,
    pushToast,
  } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const paramId = searchParams.get('projectId');
  const selected = projects.find((p) => p.id === paramId) || activeProject || null;

  const [tab, setTab] = useState<TabKey>('functional');
  const [draft, setDraft] = useState<ProjectData | null>(selected ? structuredClone(selected) : null);

  // FR form
  const [editingFrId, setEditingFrId] = useState<string | null>(null);
  const [frTitle, setFrTitle] = useState('');
  const [frDesc, setFrDesc] = useState('');
  const [frPriority, setFrPriority] = useState<PriorityLevel>('High');
  const [frRole, setFrRole] = useState('');
  const [frExpected, setFrExpected] = useState('');

  // NFR form
  const [nfrCategory, setNfrCategory] = useState('Performance');
  const [nfrCustomCat, setNfrCustomCat] = useState('');
  const [nfrDesc, setNfrDesc] = useState('');
  const [nfrMetric, setNfrMetric] = useState('');

  useEffect(() => {
    if (paramId && projects.some((p) => p.id === paramId)) {
      setActiveProjectId(paramId);
    }
  }, [paramId, projects, setActiveProjectId]);

  useEffect(() => {
    setDraft(selected ? structuredClone(selected) : null);
  }, [selected?.id]);

  if (!draft) {
    return (
      <DashboardShell title="Requirements" subtitle="Select or create a project to manage its requirements.">
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-900 dark:text-white">No project selected</p>
          <Link
            to="/projects/new"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Create New Project
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const report = validateProjectRequirements(draft);

  const persist = (next: ProjectData, notice?: string) => {
    setDraft(next);
    upsertProject(next);
    if (notice) pushToast({ type: 'success', title: notice });
  };

  const nextFrCode = (list: FunctionalRequirement[]) => {
    const maxNum = list.reduce((acc, item) => {
      const m = item.id.match(/(\d+)$/);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    return `FR-${String(maxNum + 1).padStart(3, '0')}`;
  };

  const nextNfrCode = (list: NonFunctionalRequirement[]) => {
    const maxNum = list.reduce((acc, item) => {
      const m = item.id.match(/(\d+)$/);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    return `NFR-${String(maxNum + 1).padStart(3, '0')}`;
  };

  const submitFr = () => {
    if (frTitle.trim().length < 3 || frDesc.trim().length < 8) {
      pushToast({ type: 'error', title: 'Add a requirement title and description.' });
      return;
    }

    if (editingFrId) {
      const nextList = draft.functionalRequirements.map((r) =>
        r.id === editingFrId
          ? {
              ...r,
              title: frTitle.trim(),
              description: frDesc.trim(),
              priority: frPriority,
              userRole: frRole.trim() || 'All Users',
              expectedResult: frExpected.trim(),
              source: 'confirmed' as const,
            }
          : r
      );
      persist({ ...draft, functionalRequirements: nextList }, `Updated ${editingFrId}`);
      setEditingFrId(null);
    } else {
      const newReq: FunctionalRequirement = {
        id: nextFrCode(draft.functionalRequirements),
        title: frTitle.trim(),
        description: frDesc.trim(),
        priority: frPriority,
        userRole: frRole.trim() || 'All Users',
        expectedResult: frExpected.trim(),
        source: 'confirmed',
      };
      persist(
        { ...draft, functionalRequirements: [...draft.functionalRequirements, newReq] },
        `Added ${newReq.id}`
      );
    }
    setFrTitle('');
    setFrDesc('');
    setFrExpected('');
    setFrRole('');
    setFrPriority('High');
  };

  const startEditFr = (r: FunctionalRequirement) => {
    setEditingFrId(r.id);
    setFrTitle(r.title);
    setFrDesc(r.description);
    setFrPriority(r.priority);
    setFrRole(r.userRole);
    setFrExpected(r.expectedResult);
    setTab('functional');
  };

  const submitNfr = () => {
    const category = nfrCategory === '__custom__' ? nfrCustomCat.trim() : nfrCategory;
    if (!category || nfrDesc.trim().length < 8) {
      pushToast({ type: 'error', title: 'Provide a category and requirement description.' });
      return;
    }
    const newReq: NonFunctionalRequirement = {
      id: nextNfrCode(draft.nonFunctionalRequirements),
      category,
      description: nfrDesc.trim(),
      metric: nfrMetric.trim(),
      source: 'confirmed',
    };
    persist(
      { ...draft, nonFunctionalRequirements: [...draft.nonFunctionalRequirements, newReq] },
      `Added ${newReq.id}`
    );
    setNfrDesc('');
    setNfrMetric('');
    setNfrCustomCat('');
  };

  const handleGenerateSRS = () => {
    const doc = generateDocumentFromProject(draft);
    navigate(`/documents/${doc.id}`);
  };

  return (
    <DashboardShell
      title="Requirements Manager"
      subtitle="Define functional, non-functional, technical, system, and external interface requirements."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={draft.id}
            onChange={(e) => {
              setActiveProjectId(e.target.value);
              navigate(`/requirements?projectId=${encodeURIComponent(e.target.value)}`);
            }}
            aria-label="Active project"
            className="h-9 max-w-[220px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleGenerateSRS}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Generate SRS</span>
          </button>
        </div>
      }
    >
      {/* Completeness banner */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Specification readiness ·{' '}
            <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
              {report.score}%
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {report.missingAreas.length > 0
              ? `Open areas: ${report.missingAreas.slice(0, 3).join(', ')}${report.missingAreas.length > 3 ? ` +${report.missingAreas.length - 3} more` : ''}`
              : 'All core requirement sections are populated and ready to generate.'}
          </p>
        </div>
        <Link
          to={`/ai-assistant?projectId=${encodeURIComponent(draft.id)}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3.5 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-100 whitespace-nowrap shrink-0 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Run AI Review</span>
        </Link>
      </div>

      {/* Category tabs */}
      <div className="mb-6 flex flex-wrap gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
        {(
          [
            ['functional', `Functional (${draft.functionalRequirements.length})`],
            ['nonfunctional', `Non-Functional (${draft.nonFunctionalRequirements.length})`],
            ['technical', 'Technical'],
            ['system', 'System'],
            ['interfaces', 'External Interfaces'],
          ] as Array<[TabKey, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === key
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'functional' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {editingFrId ? `Edit ${editingFrId}` : 'Add Functional Requirement'}
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                type="text"
                value={frTitle}
                onChange={(e) => setFrTitle(e.target.value)}
                placeholder="Title (e.g., Password Reset)"
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={frPriority}
                  onChange={(e) => setFrPriority(e.target.value as PriorityLevel)}
                  aria-label="Priority"
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>
                <input
                  type="text"
                  value={frRole}
                  onChange={(e) => setFrRole(e.target.value)}
                  placeholder="User Role"
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <textarea
                rows={2}
                value={frDesc}
                onChange={(e) => setFrDesc(e.target.value)}
                placeholder="Requirement description (e.g., The system shall allow registered users to reset their password via a time-limited email token.)"
                className="rounded-lg border border-slate-200 bg-white p-3 text-sm focus:border-blue-500 focus:outline-none sm:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="text"
                value={frExpected}
                onChange={(e) => setFrExpected(e.target.value)}
                placeholder="Expected result / acceptance check"
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none sm:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={submitFr}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{editingFrId ? 'Save Changes' : 'Add Requirement'}</span>
              </button>
              {editingFrId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingFrId(null);
                    setFrTitle('');
                    setFrDesc('');
                    setFrExpected('');
                    setFrRole('');
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Requirement</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {draft.functionalRequirements.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-500">
                      No functional requirements yet. Add one above or generate starters in SpecCraft AI.
                    </td>
                  </tr>
                ) : (
                  draft.functionalRequirements.map((fr) => (
                    <tr key={fr.id} className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-blue-700 tabular-nums whitespace-nowrap dark:text-blue-400">
                        {fr.id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {fr.title}
                          {fr.source === 'ai-suggested' && (
                            <span className="ml-2 text-[11px] font-medium text-violet-600 dark:text-violet-400">
                              AI-Suggested
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {fr.description}
                        </p>
                        {fr.expectedResult && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-medium">Expected:</span> {fr.expectedResult}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap dark:text-slate-300">
                        {fr.userRole}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium whitespace-nowrap">
                        <span
                          className={
                            fr.priority === 'High'
                              ? 'text-red-700 dark:text-red-400'
                              : fr.priority === 'Medium'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-600 dark:text-slate-400'
                          }
                        >
                          {fr.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => startEditFr(fr)}
                          aria-label={`Edit ${fr.id}`}
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            persist(
                              {
                                ...draft,
                                functionalRequirements: draft.functionalRequirements.filter((x) => x.id !== fr.id),
                              },
                              `Removed ${fr.id}`
                            )
                          }
                          aria-label={`Delete ${fr.id}`}
                          className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'nonfunctional' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Add Non-Functional Requirement</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <select
                value={nfrCategory}
                onChange={(e) => setNfrCategory(e.target.value)}
                aria-label="Category"
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {NFR_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__custom__">Custom Category...</option>
              </select>
              {nfrCategory === '__custom__' ? (
                <input
                  type="text"
                  value={nfrCustomCat}
                  onChange={(e) => setNfrCustomCat(e.target.value)}
                  placeholder="Enter custom category"
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              ) : (
                <input
                  type="text"
                  value={nfrMetric}
                  onChange={(e) => setNfrMetric(e.target.value)}
                  placeholder="Target metric (e.g., p95 < 400 ms, 99.9% uptime)"
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              )}
              {nfrCategory === '__custom__' && (
                <input
                  type="text"
                  value={nfrMetric}
                  onChange={(e) => setNfrMetric(e.target.value)}
                  placeholder="Target metric"
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none sm:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              )}
              <textarea
                rows={2}
                value={nfrDesc}
                onChange={(e) => setNfrDesc(e.target.value)}
                placeholder="Describe the quality expectation."
                className="rounded-lg border border-slate-200 bg-white p-3 text-sm focus:border-blue-500 focus:outline-none sm:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <button
              type="button"
              onClick={submitNfr}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Quality Requirement</span>
            </button>
          </div>

          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {draft.nonFunctionalRequirements.length === 0 ? (
              <p className="px-5 py-10 text-center text-xs text-slate-500">No non-functional requirements added yet.</p>
            ) : (
              draft.nonFunctionalRequirements.map((nfr) => (
                <div key={nfr.id} className="flex items-start justify-between gap-4 p-5">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-medium text-blue-700 tabular-nums dark:text-blue-400">
                        {nfr.id}
                      </span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-medium text-slate-900 dark:text-white">{nfr.category}</span>
                      {nfr.source === 'ai-suggested' && (
                        <span className="ml-2 text-violet-600 dark:text-violet-400">AI-Suggested</span>
                      )}
                    </p>
                    <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{nfr.description}</p>
                    {nfr.metric && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium">Target:</span> {nfr.metric}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      persist(
                        {
                          ...draft,
                          nonFunctionalRequirements: draft.nonFunctionalRequirements.filter((x) => x.id !== nfr.id),
                        },
                        `Removed ${nfr.id}`
                      )
                    }
                    aria-label={`Delete ${nfr.id}`}
                    className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'technical' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                ['frontend', 'Frontend technology', 'React, TypeScript, Tailwind CSS'],
                ['backend', 'Backend technology', 'Node.js, Express, REST API'],
                ['database', 'Database', 'PostgreSQL, MongoDB, MySQL...'],
                ['hosting', 'Hosting platform', 'AWS, Cloud Run, Vercel...'],
                ['languages', 'Programming languages', 'TypeScript, Python, SQL...'],
                ['externalApis', 'External APIs', 'Stripe, SMTP email, Maps API...'],
              ] as Array<[keyof ProjectData['technical'], string, string]>
            ).map(([field, label, placeholder]) => (
              <div key={field}>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{label}</label>
                <input
                  type="text"
                  value={draft.technical[field]}
                  onChange={(e) => setDraft({ ...draft, technical: { ...draft.technical, [field]: e.target.value } })}
                  placeholder={placeholder}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            ))}
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Third-party integrations
              </label>
              <textarea
                rows={2}
                value={draft.technical.integrations}
                onChange={(e) =>
                  setDraft({ ...draft, technical: { ...draft.technical, integrations: e.target.value } })
                }
                placeholder="SSO, analytics, webhooks, or legacy ERP adapters."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => persist(draft, 'Technical requirements saved')}
            className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            Save Technical Requirements
          </button>
        </div>
      )}

      {tab === 'system' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                ['hardware', 'Hardware requirements', 'Client 4 GB RAM; Server 4 vCPU, 16 GB RAM'],
                ['software', 'Software requirements', 'Node.js 20+, PostgreSQL 15+'],
                ['network', 'Network requirements', 'Broadband HTTPS (minimum 5 Mbps)'],
                ['browsers', 'Browser compatibility', 'Chrome, Firefox, Edge, Safari latest two versions'],
              ] as Array<[keyof ProjectData['system'], string, string]>
            ).map(([field, label, placeholder]) => (
              <div key={field}>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{label}</label>
                <input
                  type="text"
                  value={draft.system[field]}
                  onChange={(e) => setDraft({ ...draft, system: { ...draft.system, [field]: e.target.value } })}
                  placeholder={placeholder}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            ))}
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Operating system requirements
              </label>
              <input
                type="text"
                value={draft.system.operatingSystems}
                onChange={(e) => setDraft({ ...draft, system: { ...draft.system, operatingSystems: e.target.value } })}
                placeholder="Windows 10/11, macOS 13+, Linux, iOS, Android"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => persist(draft, 'System requirements saved')}
            className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            Save System Requirements
          </button>
        </div>
      )}

      {tab === 'interfaces' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-4">
            {(
              [
                ['userInterface', 'User interfaces', 'Responsive web interface, accessibility standards, print views.'],
                ['hardwareInterface', 'Hardware interfaces', 'Barcode scanners, printers, or none required.'],
                ['softwareInterface', 'Software interfaces', 'JSON REST APIs, webhooks, SDKs, or external databases.'],
                ['communicationInterface', 'Communication interfaces', 'HTTPS TLS 1.3, WebSockets, SMTP/SMS gateways.'],
              ] as Array<[keyof ProjectData['interfaces'], string, string]>
            ).map(([field, label, placeholder]) => (
              <div key={field}>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">{label}</label>
                <textarea
                  rows={2}
                  value={draft.interfaces[field]}
                  onChange={(e) => setDraft({ ...draft, interfaces: { ...draft.interfaces, [field]: e.target.value } })}
                  placeholder={placeholder}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => persist(draft, 'Interface requirements saved')}
            className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            Save Interface Requirements
          </button>
        </div>
      )}

      <div className="mt-6 flex items-center justify-end gap-3">
        <Link
          to={`/ai-assistant?projectId=${encodeURIComponent(draft.id)}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-400" />
          <span>Analyze with AI</span>
        </Link>
        <button
          type="button"
          onClick={handleGenerateSRS}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
        >
          <span>Generate SRS Document</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </DashboardShell>
  );
}
