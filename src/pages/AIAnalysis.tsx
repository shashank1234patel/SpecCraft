import { ArrowRight, CheckCircle2, Loader2, Plus, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AIChat } from '../components/AIChat';
import { DashboardShell } from '../components/DashboardShell';
import { useApp } from '../context/AppContext';
import {
  analyzeProjectIdea,
  generateAdditionalRequirements,
  improveRequirement,
  reviewProjectWithAI,
} from '../services/aiService';
import type {
  IdeaAnalysisResult,
  ProjectReviewResult,
  RequirementImprovementResult,
} from '../types/srs';
import { makeId } from '../utils/formatDate';

type ToolTab = 'idea' | 'improve' | 'review' | 'chat';

export default function AIAnalysis() {
  const {
    projects,
    activeProject,
    setActiveProjectId,
    createBlankProject,
    upsertProject,
    generateDocumentFromProject,
    settings,
    updateSettings,
    serverAIConfigured,
    pushToast,
  } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const paramId = searchParams.get('projectId');
  const project = projects.find((p) => p.id === paramId) || activeProject || null;

  const [tab, setTab] = useState<ToolTab>('idea');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [ideaInput, setIdeaInput] = useState('');
  const [ideaResult, setIdeaResult] = useState<IdeaAnalysisResult | null>(null);
  const [ideaSource, setIdeaSource] = useState<'live' | 'demo' | null>(null);

  const [reqTitle, setReqTitle] = useState('');
  const [reqDesc, setReqDesc] = useState('');
  const [reqRole, setReqRole] = useState('');
  const [improveResult, setImproveResult] = useState<RequirementImprovementResult | null>(null);
  const [improveSource, setImproveSource] = useState<'live' | 'demo' | null>(null);

  const [reviewResult, setReviewResult] = useState<ProjectReviewResult | null>(null);
  const [reviewSource, setReviewSource] = useState<'live' | 'demo' | null>(null);

  const [genFocus, setGenFocus] = useState('');

  const mode = settings.aiMode;

  const handleAnalyzeIdea = async () => {
    if (ideaInput.trim().length < 10) {
      setError('Describe your idea in at least 10 characters.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await analyzeProjectIdea(ideaInput, mode);
      setIdeaResult(res.result);
      setIdeaSource(res.source);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const applyIdeaAsNewProject = () => {
    if (!ideaResult) return;
    const newProject = createBlankProject({
      name: ideaResult.projectName || 'AI Analyzed Project',
      description: ideaResult.summary,
      objectives: {
        purpose: ideaResult.objectives[0] || ideaResult.summary,
        problemsSolved: '',
        expectedOutcomes: ideaResult.objectives.slice(1).join(' '),
        goals: ideaResult.objectives,
      },
      userRoles: ideaResult.userRoles.map((r) => ({
        id: makeId('role'),
        name: r.name,
        responsibilities: r.description,
        activities: '',
      })),
      scope: {
        included: ideaResult.scopeIncluded,
        excluded: ideaResult.scopeExcluded,
        boundaries: '',
        limitations: '',
      },
      functionalRequirements: ideaResult.functionalRequirements.map((f, i) => ({
        id: `FR-${String(i + 1).padStart(3, '0')}`,
        title: f.title,
        description: f.description,
        priority: f.priority,
        userRole: f.userRole,
        expectedResult: f.expectedResult,
        source: 'ai-suggested' as const,
      })),
      nonFunctionalRequirements: ideaResult.nonFunctionalRequirements.map((n, i) => ({
        id: `NFR-${String(i + 1).padStart(3, '0')}`,
        category: n.category,
        description: n.description,
        metric: n.metric,
        source: 'ai-suggested' as const,
      })),
      assumptions: ideaResult.assumptions,
    });
    upsertProject(newProject, `Created project: ${newProject.name}`);
    pushToast({ type: 'success', title: 'Project created' });
    navigate(`/requirements?projectId=${encodeURIComponent(newProject.id)}`);
  };

  const handleGenerateMore = async () => {
    if (!project) return;
    setError('');
    setLoading(true);
    try {
      const res = await generateAdditionalRequirements(project, genFocus, mode);
      const startFr = project.functionalRequirements.length;
      const startNfr = project.nonFunctionalRequirements.length;
      const updated = {
        ...project,
        functionalRequirements: [
          ...project.functionalRequirements,
          ...res.functionalRequirements.map((f, idx) => ({
            id: `FR-${String(startFr + idx + 1).padStart(3, '0')}`,
            title: f.title,
            description: f.description,
            priority: f.priority,
            userRole: f.userRole,
            expectedResult: f.expectedResult,
            source: 'ai-suggested' as const,
          })),
        ],
        nonFunctionalRequirements: [
          ...project.nonFunctionalRequirements,
          ...res.nonFunctionalRequirements.map((n, idx) => ({
            id: `NFR-${String(startNfr + idx + 1).padStart(3, '0')}`,
            category: n.category,
            description: n.description,
            metric: n.metric,
            source: 'ai-suggested' as const,
          })),
        ],
      };
      upsertProject(updated, `Added requirements to ${project.name}`);
      pushToast({
        type: 'success',
        title: `Added ${res.functionalRequirements.length} FR & ${res.nonFunctionalRequirements.length} NFR`,
      });
      setGenFocus('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate requirements.');
    } finally {
      setLoading(false);
    }
  };

  const handleImproveRequirement = async () => {
    if (reqDesc.trim().length < 6) {
      setError('Enter a requirement to improve.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await improveRequirement(reqTitle, reqDesc, reqRole, mode);
      setImproveResult(res.result);
      setImproveSource(res.source);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Improvement failed.');
    } finally {
      setLoading(false);
    }
  };

  const addImprovedToProject = () => {
    if (!project || !improveResult) return;
    const nextIdx = project.functionalRequirements.length + 1;
    upsertProject(
      {
        ...project,
        functionalRequirements: [
          ...project.functionalRequirements,
          {
            id: `FR-${String(nextIdx).padStart(3, '0')}`,
            title: improveResult.improvedTitle,
            description: improveResult.improvedDescription,
            priority: improveResult.suggestedPriority,
            userRole: reqRole.trim() || 'All Users',
            expectedResult: improveResult.expectedResult,
            source: 'ai-suggested',
          },
        ],
      },
      `Added improved requirement to ${project.name}`
    );
    pushToast({ type: 'success', title: `Added FR-${String(nextIdx).padStart(3, '0')}` });
  };

  const handleReviewProject = async () => {
    if (!project) return;
    setError('');
    setLoading(true);
    try {
      const res = await reviewProjectWithAI(project, mode);
      setReviewResult(res.result);
      setReviewSource(res.source);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardShell
      title="AI Assistant"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-full border border-[#EBEAE6] bg-white p-0.5 dark:border-slate-700 dark:bg-[#111827]">
            <button
              type="button"
              onClick={() => updateSettings({ aiMode: 'live' })}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'live'
                  ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                  : 'text-[#5B6472] dark:text-slate-400'
              }`}
            >
              Live AI
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ aiMode: 'demo' })}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'demo'
                  ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                  : 'text-[#5B6472] dark:text-slate-400'
              }`}
            >
              Offline
            </button>
          </div>
          {projects.length > 0 && (
            <select
              value={project?.id || ''}
              onChange={(e) => setActiveProjectId(e.target.value)}
              aria-label="Active project context"
              className="h-9 max-w-[190px] rounded-full border border-[#EBEAE6] bg-white px-3.5 text-xs font-semibold text-[#09192F] dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </div>
      }
    >
      {/* Mode status */}
      <div className="mb-5 rounded-2xl border border-[#EBEAE6] bg-white px-4 py-2.5 text-xs text-[#5B6472] dark:border-slate-800 dark:bg-[#111827] dark:text-slate-400">
        {mode === 'live' ? (
          serverAIConfigured ? (
            <span>
              <strong className="font-semibold text-[#2B7A3E] dark:text-emerald-400">Live Gemini AI</strong> ready.
            </span>
          ) : (
            <span>
              <strong className="font-semibold text-[#B45309] dark:text-amber-400">API key not set.</strong> Switch to Offline mode for instant templates.
            </span>
          )
        ) : (
          <span>
            <strong className="font-semibold text-[#09192F] dark:text-white">Offline Template Mode</strong> — uses local sample drafts.
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-1 rounded-full border border-[#EBEAE6] bg-white p-1 shadow-[0_2px_10px_rgba(9,25,47,0.025)] dark:border-slate-800 dark:bg-[#111827]">
        {(
          [
            ['idea', 'Idea Analyzer'],
            ['improve', 'Improve'],
            ['review', 'Review'],
            ['chat', 'Chat'],
          ] as Array<[ToolTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setTab(key);
              setError('');
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === key
                ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                : 'text-[#5B6472] hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {tab === 'idea' && (
        <div className="space-y-5">
          <div className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="text-base font-bold text-[#09192F] dark:text-white">Describe your software idea</h2>
            <textarea
              rows={3}
              value={ideaInput}
              onChange={(e) => setIdeaInput(e.target.value)}
              placeholder="e.g., A college portal with attendance, grades, and fee payments."
              className="mt-3 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={handleAnalyzeIdea}
                className="inline-flex items-center gap-2 rounded-full bg-[#09192F] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#132C4E] disabled:opacity-60 dark:bg-amber-500 dark:text-[#09192F]"
              >
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>Analyze Idea</span>
              </button>

              {project && (
                <div className="flex flex-1 flex-wrap items-center gap-2 sm:justify-end">
                  <input
                    type="text"
                    value={genFocus}
                    onChange={(e) => setGenFocus(e.target.value)}
                    placeholder="Focus (e.g., security)"
                    className="h-9 min-w-[180px] rounded-full border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-xs focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGenerateMore}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#EBEAE6] bg-white px-3.5 py-2 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add to {project.name.split(' ')[0]}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {ideaResult && (
            <div className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex flex-col justify-between gap-4 border-b border-[#EBEAE6] pb-4 sm:flex-row sm:items-center dark:border-slate-800">
                <div>
                  <span className="text-[11px] font-semibold text-[#B45309] dark:text-amber-400">
                    {ideaSource === 'live' ? 'Gemini AI' : 'Offline Template'}
                  </span>
                  <h3 className="mt-0.5 text-lg font-bold text-[#09192F] dark:text-white">
                    {ideaResult.projectName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={applyIdeaAsNewProject}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#09192F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] whitespace-nowrap dark:bg-amber-500 dark:text-[#09192F]"
                >
                  <span>Create Project</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#4B5563] dark:text-slate-300">{ideaResult.summary}</p>

              <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <h4 className="text-xs font-semibold text-[#09192F] dark:text-white">Objectives</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-400">
                    {ideaResult.objectives.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-[#09192F] dark:text-white">User Roles</h4>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#5B6472] dark:text-slate-400">
                    {ideaResult.userRoles.map((r) => (
                      <li key={r.name}>
                        <strong className="text-[#09192F] dark:text-slate-200">{r.name}:</strong> {r.description}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-5">
                <h4 className="text-xs font-semibold text-[#09192F] dark:text-white">
                  Requirements ({ideaResult.functionalRequirements.length})
                </h4>
                <div className="mt-2 divide-y divide-[#EBEAE6] rounded-2xl border border-[#EBEAE6] dark:divide-slate-800 dark:border-slate-700">
                  {ideaResult.functionalRequirements.map((f, i) => (
                    <div key={`${f.title}-${i}`} className="p-3.5 text-xs">
                      <p className="font-semibold text-[#09192F] dark:text-white">
                        {f.title} · {f.priority}
                      </p>
                      <p className="mt-1 text-[#5B6472] dark:text-slate-400">{f.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'improve' && (
        <div className="space-y-5">
          <div className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="text-base font-bold text-[#09192F] dark:text-white">Rewrite a rough requirement</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={reqTitle}
                onChange={(e) => setReqTitle(e.target.value)}
                placeholder="Title"
                className="h-10 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="text"
                value={reqRole}
                onChange={(e) => setReqRole(e.target.value)}
                placeholder="User role"
                className="h-10 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <textarea
                rows={3}
                value={reqDesc}
                onChange={(e) => setReqDesc(e.target.value)}
                placeholder='e.g., "Login should be fast and secure."'
                className="rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3.5 text-sm focus:border-[#09192F]/40 focus:bg-white focus:outline-none sm:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleImproveRequirement}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#09192F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] disabled:opacity-60 dark:bg-amber-500 dark:text-[#09192F]"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span>Improve</span>
            </button>
          </div>

          {improveResult && (
            <div className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex flex-col justify-between gap-3 border-b border-[#EBEAE6] pb-4 sm:flex-row sm:items-center dark:border-slate-800">
                <div>
                  <span className="text-[11px] font-semibold text-[#B45309] dark:text-amber-400">
                    {improveSource === 'live' ? 'Gemini AI' : 'Offline Template'}
                  </span>
                  <h3 className="mt-0.5 text-base font-bold text-[#09192F] dark:text-white">
                    {improveResult.improvedTitle} · {improveResult.suggestedPriority}
                  </h3>
                </div>
                {project && (
                  <button
                    type="button"
                    onClick={addImprovedToProject}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#09192F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add to {project.name.split(' ')[0]}</span>
                  </button>
                )}
              </div>

              <div className="mt-4 space-y-4 text-sm">
                <p className="rounded-2xl border border-[#D4ECD9] bg-[#F2FBF4] p-4 text-[#09192F] dark:border-emerald-900/50 dark:bg-emerald-950/25 dark:text-slate-100">
                  {improveResult.improvedDescription}
                </p>
                <p className="text-xs text-[#5B6472] dark:text-slate-300">
                  <strong className="text-[#09192F] dark:text-white">Expected:</strong> {improveResult.expectedResult}
                </p>
                <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold text-[#09192F] dark:text-white">Issues found</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-400">
                      {improveResult.ambiguitiesFound.map((a) => (
                        <li key={a}>{a}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#09192F] dark:text-white">Missing details</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-400">
                      {improveResult.missingInformation.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'review' && (
        <div className="space-y-5">
          <div className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="text-base font-bold text-[#09192F] dark:text-white">
              {project ? `Review "${project.name}"` : 'Select a project to review'}
            </h2>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={loading || !project}
                onClick={handleReviewProject}
                className="inline-flex items-center gap-2 rounded-full bg-[#09192F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] disabled:opacity-60 dark:bg-amber-500 dark:text-[#09192F]"
              >
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                <span>Run Review</span>
              </button>
              {project && (
                <button
                  type="button"
                  onClick={() => {
                    const doc = generateDocumentFromProject(project);
                    navigate(`/documents/${doc.id}`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#EBEAE6] bg-white px-4 py-2 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <span>Generate SRS</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {reviewResult && (
            <div className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex items-end justify-between border-b border-[#EBEAE6] pb-4 dark:border-slate-800">
                <div>
                  <span className="text-[11px] font-semibold text-[#B45309] dark:text-amber-400">
                    {reviewSource === 'live' ? 'Gemini AI' : 'Offline Review'}
                  </span>
                  <p className="mt-1 text-sm text-[#4B5563] dark:text-slate-300">{reviewResult.summary}</p>
                </div>
                <span className="font-display text-3xl font-bold text-[#09192F] tabular-nums dark:text-white">
                  {reviewResult.completenessScore}%
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <h4 className="text-xs font-semibold text-[#09192F] dark:text-white">Missing</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-400">
                    {reviewResult.missingRequirements.length > 0 ? (
                      reviewResult.missingRequirements.map((m) => <li key={m}>{m}</li>)
                    ) : (
                      <li>No major gaps found.</li>
                    )}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-[#09192F] dark:text-white">Conflicts</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-400">
                    {reviewResult.potentialConflicts.length > 0 ? (
                      reviewResult.potentialConflicts.map((c) => <li key={c}>{c}</li>)
                    ) : (
                      <li>None found.</li>
                    )}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-[#09192F] dark:text-white">Suggestions</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-400">
                    {reviewResult.suggestions.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-[#09192F] dark:text-white">Questions</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-400">
                    {reviewResult.followUpQuestions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'chat' && <AIChat project={project} aiMode={mode} />}
    </DashboardShell>
  );
}
