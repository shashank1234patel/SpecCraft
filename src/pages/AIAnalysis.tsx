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

  // Idea analysis state
  const [ideaInput, setIdeaInput] = useState('');
  const [ideaResult, setIdeaResult] = useState<IdeaAnalysisResult | null>(null);
  const [ideaSource, setIdeaSource] = useState<'live' | 'demo' | null>(null);

  // Requirement improvement state
  const [reqTitle, setReqTitle] = useState('');
  const [reqDesc, setReqDesc] = useState('');
  const [reqRole, setReqRole] = useState('');
  const [improveResult, setImproveResult] = useState<RequirementImprovementResult | null>(null);
  const [improveSource, setImproveSource] = useState<'live' | 'demo' | null>(null);

  // Review state
  const [reviewResult, setReviewResult] = useState<ProjectReviewResult | null>(null);
  const [reviewSource, setReviewSource] = useState<'live' | 'demo' | null>(null);

  // Focus generator state
  const [genFocus, setGenFocus] = useState('');

  const mode = settings.aiMode;

  const handleAnalyzeIdea = async () => {
    if (ideaInput.trim().length < 10) {
      setError('Describe your project idea in at least 10 characters.');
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
    upsertProject(newProject, `Created project from AI analysis: ${newProject.name}`);
    pushToast({
      type: 'success',
      title: 'Project created from AI analysis',
      description: 'Review and confirm each suggested requirement.',
    });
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
      upsertProject(updated, `Added AI-suggested requirements to ${project.name}`);
      pushToast({
        type: 'success',
        title: 'Requirements added',
        description: `Added ${res.functionalRequirements.length} FR and ${res.nonFunctionalRequirements.length} NFR entries marked [AI-Suggested].`,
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
      setError('Paste a draft requirement description to improve.');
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
    pushToast({ type: 'success', title: `Added FR-${String(nextIdx).padStart(3, '0')} to ${project.name}` });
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
      title="SpecCraft AI"
      subtitle="Analyze project ideas, rewrite ambiguous requirements, detect missing coverage, and chat with your requirements architect."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg bg-slate-200/70 p-0.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => updateSettings({ aiMode: 'live' })}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'live'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Live Gemini AI
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ aiMode: 'demo' })}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'demo'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Offline Template Mode
            </button>
          </div>
          {projects.length > 0 && (
            <select
              value={project?.id || ''}
              onChange={(e) => setActiveProjectId(e.target.value)}
              aria-label="Active project context"
              className="h-9 max-w-[200px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
      {/* Honest mode banner */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        {mode === 'live' ? (
          serverAIConfigured ? (
            <span>
              <strong className="font-semibold text-slate-900 dark:text-white">Live Gemini AI is active.</strong>{' '}
              Requests run securely through the backend API route. Generated items are tagged for stakeholder review.
            </span>
          ) : (
            <span>
              <strong className="font-semibold text-amber-700 dark:text-amber-400">Server AI key not detected.</strong>{' '}
              Live Gemini calls will report a configuration error until GEMINI_API_KEY is available on the server. Use Offline Template Mode for deterministic local samples.
            </span>
          )
        ) : (
          <span>
            <strong className="font-semibold text-slate-900 dark:text-white">Offline Template Mode active.</strong>{' '}
            Responses use deterministic local SRS templates and are not connected to a live AI model.
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
        {(
          [
            ['idea', 'Idea Analyzer'],
            ['improve', 'Improve Requirement'],
            ['review', 'Project Review'],
            ['chat', 'AI Chat'],
          ] as Array<[ToolTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setTab(key);
              setError('');
            }}
            className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === key
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {tab === 'idea' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Analyze a Software Idea</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Describe your concept in plain language to extract structured objectives, roles, scope, and starter requirements.
            </p>
            <textarea
              rows={3}
              value={ideaInput}
              onChange={(e) => setIdeaInput(e.target.value)}
              placeholder='Example: "Create a college management system with course enrollment, attendance alerts, grading, and fee invoicing."'
              className="mt-4 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={handleAnalyzeIdea}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-60"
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
                    placeholder="Focus area (e.g., payments, security)"
                    className="h-9 min-w-[200px] rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGenerateMore}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Append Reqs to {project.name.split(' ')[0]}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {ideaResult && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
                <div>
                  <p className="text-xs font-medium text-violet-600 dark:text-violet-400">
                    {ideaSource === 'live' ? 'Gemini AI Structured Output' : 'Offline Template Structured Output'}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
                    {ideaResult.projectName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={applyIdeaAsNewProject}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap dark:bg-blue-500 dark:hover:bg-blue-600"
                >
                  <span>Create Project from Results</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{ideaResult.summary}</p>

              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Objectives</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-400">
                    {ideaResult.objectives.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Suggested User Roles</h4>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    {ideaResult.userRoles.map((r) => (
                      <li key={r.name}>
                        <strong className="text-slate-800 dark:text-slate-200">{r.name}:</strong> {r.description}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6">
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
                  Suggested Functional Requirements ({ideaResult.functionalRequirements.length})
                </h4>
                <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                  {ideaResult.functionalRequirements.map((f, i) => (
                    <div key={`${f.title}-${i}`} className="p-3 text-xs">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {f.title} · {f.priority} · {f.userRole}
                      </p>
                      <p className="mt-1 text-slate-600 dark:text-slate-400">{f.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              {(ideaResult.assumptions.length > 0 || ideaResult.followUpQuestions.length > 0) && (
                <div className="mt-6 grid grid-cols-1 gap-6 border-t border-slate-200 pt-5 md:grid-cols-2 dark:border-slate-800">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Assumptions to Confirm</h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-400">
                      {ideaResult.assumptions.map((a) => (
                        <li key={a}>{a}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Follow-Up Questions</h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-400">
                      {ideaResult.followUpQuestions.map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'improve' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Improve an Unclear Requirement</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Submit a rough or ambiguous statement to flag vague words, missing metrics, and rewrite it cleanly.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={reqTitle}
                onChange={(e) => setReqTitle(e.target.value)}
                placeholder="Draft title (e.g., Fast Login)"
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="text"
                value={reqRole}
                onChange={(e) => setReqRole(e.target.value)}
                placeholder="User role (e.g., Registered User)"
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <textarea
                rows={3}
                value={reqDesc}
                onChange={(e) => setReqDesc(e.target.value)}
                placeholder='Example: "The login page should be super fast, easy to use, and very secure etc."'
                className="rounded-lg border border-slate-200 bg-white p-3 text-sm sm:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleImproveRequirement}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span>Analyze & Rewrite</span>
            </button>
          </div>

          {improveResult && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
                <div>
                  <p className="text-xs font-medium text-violet-600 dark:text-violet-400">
                    {improveSource === 'live' ? 'Gemini AI Critique' : 'Offline Template Critique'}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                    {improveResult.improvedTitle} · {improveResult.suggestedPriority} Priority
                  </h3>
                </div>
                {project && (
                  <button
                    type="button"
                    onClick={addImprovedToProject}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add to {project.name.split(' ')[0]}</span>
                  </button>
                )}
              </div>

              <div className="mt-4 space-y-4 text-sm">
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Rewritten Requirement</p>
                  <p className="mt-1 rounded-lg bg-slate-50 p-3 text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                    {improveResult.improvedDescription}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Suggested Expected Result</p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{improveResult.expectedResult}</p>
                </div>
                <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">Ambiguities Found</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-400">
                      {improveResult.ambiguitiesFound.map((a) => (
                        <li key={a}>{a}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">Missing Information</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-400">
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
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Pre-Generation SRS Review
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {project
                ? `Audit "${project.name}" for missing security rules, error handling, roles, or conflicting priorities.`
                : 'Select a project above to run a completeness audit.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={loading || !project}
                onClick={handleReviewProject}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                <span>Run Completeness Review</span>
              </button>
              {project && (
                <button
                  type="button"
                  onClick={() => {
                    const doc = generateDocumentFromProject(project);
                    navigate(`/documents/${doc.id}`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <span>Generate SRS Now</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {reviewResult && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-end justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
                <div>
                  <p className="text-xs font-medium text-violet-600 dark:text-violet-400">
                    {reviewSource === 'live' ? 'Gemini AI Audit' : 'Deterministic Offline Audit'}
                  </p>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{reviewResult.summary}</p>
                </div>
                <span className="font-display text-3xl font-bold text-slate-900 tabular-nums dark:text-white">
                  {reviewResult.completenessScore}%
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Missing Requirements</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-400">
                    {reviewResult.missingRequirements.length > 0 ? (
                      reviewResult.missingRequirements.map((m) => <li key={m}>{m}</li>)
                    ) : (
                      <li>No major missing areas detected.</li>
                    )}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Potential Conflicts</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-400">
                    {reviewResult.potentialConflicts.length > 0 ? (
                      reviewResult.potentialConflicts.map((c) => <li key={c}>{c}</li>)
                    ) : (
                      <li>No conflicts identified.</li>
                    )}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Suggestions</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-400">
                    {reviewResult.suggestions.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-900 dark:text-white">Follow-Up Questions</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-400">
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
