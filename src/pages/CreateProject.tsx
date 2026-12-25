import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DashboardShell } from '../components/DashboardShell';
import { ProgressBar } from '../components/ProgressBar';
import { ProjectReviewStep } from '../components/ProjectReviewStep';
import { AnalysisProgress } from '../components/AnalysisProgress';
import { useApp } from '../context/AppContext';
import {
  analyzeFullProjectIdea,
  analyzeProjectSection,
  createCompletedProjectAnalysisProgress,
  createProjectAnalysisDraft,
  createProjectAnalysisProgress,
  mergeProjectAnalysis,
  regenerateSectionWithAI,
} from '../services/aiService';
import type { ProjectAnalysisProgress, ProjectAnalysisSection } from '../services/aiService';
import type {
  AIMode,
  FullProjectAnalysis,
  FullProjectIdeaInput,
  ProjectData,
  TechRecommendationItem,
} from '../types/srs';
import { makeId, todayIsoDate } from '../utils/formatDate';

const STEPS = ['Project Idea', 'AI Analysis', 'Review & Confirm', 'Generate SRS'];

const USER_OPTIONS = [
  'Students',
  'Teachers',
  'Customers',
  'Administrators',
  'Employees',
  'General Public',
  'Other',
];

const INPUT_CLS =
  'mt-1.5 h-10 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm text-[#09192F] placeholder:text-[#8C93A0] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white dark:placeholder:text-slate-400';
const TEXTAREA_CLS =
  'mt-1.5 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3.5 text-sm text-[#09192F] placeholder:text-[#8C93A0] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white dark:placeholder:text-slate-400';

function projectToAnalysis(project: ProjectData): FullProjectAnalysis {
  const arch = project.architecture;
  const fallbackRecs: TechRecommendationItem[] = [];
  if (!arch?.recommendations?.length) {
    if (project.technical.frontend) {
      fallbackRecs.push({
        id: makeId('tech'),
        layer: 'Frontend',
        technology: project.technical.frontend,
        purpose: 'User interface layer for the application.',
        whySelected: 'Carried over from your project configuration.',
        essential: 'Essential',
        simplerAlternative: 'Simple responsive web template if scope is minimal.',
      });
    }
    if (project.technical.backend) {
      fallbackRecs.push({
        id: makeId('tech'),
        layer: 'Backend',
        technology: project.technical.backend,
        purpose: 'Server-side logic and API layer.',
        whySelected: 'Carried over from your project configuration.',
        essential: 'Essential',
        simplerAlternative: 'Managed serverless functions.',
      });
    }
    if (project.technical.database) {
      fallbackRecs.push({
        id: makeId('tech'),
        layer: 'Database',
        technology: project.technical.database,
        purpose: 'Stores structured application records.',
        whySelected: 'Carried over from your project configuration.',
        essential: 'Essential',
        simplerAlternative: 'SQLite for a small single-server prototype.',
      });
    }
    if (project.technical.hosting) {
      fallbackRecs.push({
        id: makeId('tech'),
        layer: 'Hosting & Deployment',
        technology: project.technical.hosting,
        purpose: 'Hosts the application with HTTPS.',
        whySelected: 'Carried over from your project configuration.',
        essential: 'Essential',
        simplerAlternative: 'Managed PaaS hosting.',
      });
    }
  }

  return {
    projectName: project.name || 'Untitled Project',
    projectType: project.type || 'Web Application',
    category: project.category || 'Software Application',
    overview: project.description || '',
    purpose: project.objectives.purpose || '',
    problemsSolved: project.objectives.problemsSolved || '',
    expectedOutcomes: project.objectives.expectedOutcomes || '',
    objectives: [...project.objectives.goals],
    scopeIncluded: [...project.scope.included],
    scopeExcluded: [...project.scope.excluded],
    targetAudience: project.targetAudience || '',
    userRoles: project.userRoles.map((r) => ({
      name: r.name,
      responsibilities: r.responsibilities,
      permissions: r.activities,
    })),
    mainFeatures: [...project.scope.included],
    functionalRequirements: project.functionalRequirements.map((f) => ({
      title: f.title,
      description: f.description,
      priority: f.priority,
      userRole: f.userRole,
      expectedResult: f.expectedResult,
    })),
    nonFunctionalRequirements: project.nonFunctionalRequirements.map((n) => ({
      category: n.category,
      description: n.description,
      metric: n.metric,
    })),
    recommendations: arch?.recommendations?.length
      ? arch.recommendations.map((r) => ({ ...r }))
      : fallbackRecs,
    frontendArchitecture: arch?.frontendArchitecture || '',
    backendArchitecture: arch?.backendArchitecture || '',
    databaseNotes: arch?.databaseNotes || '',
    apiIntegrationsNotes: arch?.apiIntegrationsNotes || project.technical.externalApis || '',
    authenticationRequirements: arch?.authenticationRequirements || '',
    securityRequirements: arch?.securityRequirements?.length ? [...arch.securityRequirements] : [],
    systemArchitecture: arch?.systemArchitecture || '',
    hardwareRequirements: project.system.hardware || '',
    softwareRequirements: project.system.software || '',
    networkRequirements: project.system.network || 'Broadband internet connection with HTTPS/TLS 1.2+.',
    browserSupport: project.system.browsers || 'Latest Chrome, Edge, Firefox, and Safari.',
    operatingSystems: project.system.operatingSystems || 'Windows, macOS, Linux, iOS, and Android.',
    deploymentSummary: arch?.deploymentSummary || project.technical.hosting || '',
    futureEnhancements: [...project.futureEnhancements],
    assumptions: [...project.assumptions],
    conflictsDetected: [],
    followUpQuestions: [],
  };
}

function findRec(recs: TechRecommendationItem[], matcher: RegExp): string {
  const found = recs.find((r) => matcher.test(r.layer));
  return found ? found.technology : '';
}

function buildProjectFromAnalysis(
  base: ProjectData,
  analysis: FullProjectAnalysis,
  source: AIMode,
  ownerFallback: string
): ProjectData {
  const recs = analysis.recommendations;
  const frontend = findRec(recs, /front/i) || base.technical.frontend;
  const backend = findRec(recs, /back/i) || base.technical.backend;
  const database = findRec(recs, /data|db/i) || base.technical.database;
  const hosting = findRec(recs, /host|deploy|cloud/i) || base.technical.hosting;
  const apis = findRec(recs, /api|integrat/i) || analysis.apiIntegrationsNotes || base.technical.externalApis;
  const languages = findRec(recs, /lang/i) || base.technical.languages;

  return {
    ...base,
    name: analysis.projectName.trim() || base.name || 'Untitled Project',
    description: analysis.overview.trim() || base.description,
    type: analysis.projectType.trim() || base.type || 'Web Application',
    category: analysis.category.trim() || base.category || 'Software Application',
    owner: base.owner || ownerFallback || 'Project Owner',
    version: base.version || '1.0',
    creationDate: base.creationDate || todayIsoDate(),
    updatedAt: new Date().toISOString(),
    objectives: {
      purpose: analysis.purpose.trim() || analysis.overview.trim(),
      problemsSolved: analysis.problemsSolved.trim(),
      expectedOutcomes: analysis.expectedOutcomes.trim(),
      goals: analysis.objectives.filter(Boolean),
    },
    targetAudience: analysis.targetAudience.trim(),
    userRoles: analysis.userRoles
      .filter((r) => r.name.trim())
      .map((r) => ({
        id: makeId('role'),
        name: r.name.trim(),
        responsibilities: r.responsibilities.trim(),
        activities: r.permissions.trim(),
      })),
    scope: {
      included:
        analysis.scopeIncluded.length > 0
          ? analysis.scopeIncluded.filter(Boolean)
          : analysis.mainFeatures.filter(Boolean),
      excluded: analysis.scopeExcluded.filter(Boolean),
      boundaries: base.scope.boundaries || `Focused on ${analysis.projectType || 'web'} deployment for ${analysis.targetAudience || 'intended users'}.`,
      limitations: base.scope.limitations || 'Dependent on internet connectivity and selected third-party services.',
    },
    functionalRequirements: analysis.functionalRequirements
      .filter((f) => f.title.trim())
      .map((f, idx) => ({
        id: `FR-${String(idx + 1).padStart(3, '0')}`,
        title: f.title.trim(),
        description: f.description.trim(),
        priority: f.priority,
        userRole: f.userRole.trim() || 'All Users',
        expectedResult: f.expectedResult.trim() || 'Completes cleanly with clear confirmation.',
        source: source === 'live' ? 'ai-suggested' : 'confirmed',
      })),
    nonFunctionalRequirements: analysis.nonFunctionalRequirements
      .filter((n) => n.description.trim())
      .map((n, idx) => ({
        id: `NFR-${String(idx + 1).padStart(3, '0')}`,
        category: n.category.trim() || 'Quality',
        description: n.description.trim(),
        metric: n.metric.trim() || 'To be confirmed',
        source: source === 'live' ? 'ai-suggested' : 'confirmed',
      })),
    technical: {
      frontend,
      backend,
      database,
      hosting,
      languages,
      externalApis: apis,
      integrations: analysis.apiIntegrationsNotes.trim(),
    },
    system: {
      hardware: analysis.hardwareRequirements.trim(),
      software: analysis.softwareRequirements.trim(),
      network: analysis.networkRequirements.trim(),
      browsers: analysis.browserSupport.trim(),
      operatingSystems: analysis.operatingSystems.trim(),
    },
    interfaces: {
      userInterface: analysis.frontendArchitecture.trim(),
      hardwareInterface: base.interfaces.hardwareInterface || 'Standard keyboard, mouse, and touch display support.',
      softwareInterface: analysis.apiIntegrationsNotes.trim() || base.interfaces.softwareInterface,
      communicationInterface: 'HTTPS (TLS 1.2+) JSON REST API communication.',
    },
    assumptions: analysis.assumptions.filter(Boolean),
    futureEnhancements: analysis.futureEnhancements.filter(Boolean),
    architecture: {
      recommendations: recs,
      frontendArchitecture: analysis.frontendArchitecture.trim(),
      backendArchitecture: analysis.backendArchitecture.trim(),
      databaseNotes: analysis.databaseNotes.trim(),
      apiIntegrationsNotes: analysis.apiIntegrationsNotes.trim(),
      authenticationRequirements: analysis.authenticationRequirements.trim(),
      securityRequirements: analysis.securityRequirements.filter(Boolean),
      systemArchitecture: analysis.systemArchitecture.trim(),
      deploymentSummary: analysis.deploymentSummary.trim(),
      source,
    },
  };
}

export default function CreateProject() {
  const {
    user,
    projects,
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

  const existingId = searchParams.get('projectId');
  const initializedRef = useRef<string | null>(null);

  const [baseProject, setBaseProject] = useState<ProjectData>(() => createBlankProject());
  const [step, setStep] = useState(0);

  // Step 1 — Simple beginner-friendly inputs ONLY
  const [idea, setIdea] = useState<FullProjectIdeaInput>({
    projectName: '',
    description: '',
    targetUsers: [],
    additionalUsers: [],
    otherUser: '',
    mainPurpose: '',
    additionalInfo: '',
    techStackMode: undefined,
    techStackPreference: '',
  });
  const [newUserRole, setNewUserRole] = useState('');
  const [formError, setFormError] = useState('');

  const [analysisProgress, setAnalysisProgress] = useState<ProjectAnalysisProgress>(createProjectAnalysisProgress);
  const [retryingSection, setRetryingSection] = useState<ProjectAnalysisSection | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const analysisRequestRef = useRef(false);
  const retryRequestRef = useRef(false);

  // Step 3 — Generated / Editable review state
  const [analysis, setAnalysis] = useState<FullProjectAnalysis | null>(null);
  const [analysisSource, setAnalysisSource] = useState<AIMode>('demo');
  const [regeneratingKey, setRegeneratingKey] = useState<string | null>(null);

  const effectiveMode: AIMode =
    settings.aiMode === 'live' && serverAIConfigured ? 'live' : 'demo';

  // Load existing project if ?projectId is passed (e.g. from Templates -> Customize)
  useEffect(() => {
    if (!existingId || initializedRef.current === existingId) return;
    const found = projects.find((p) => p.id === existingId);
    if (!found) return;
    initializedRef.current = existingId;
    const cloned = structuredClone(found);
    setBaseProject(cloned);
    setIdea({
      projectName: cloned.name || '',
      description: cloned.description || '',
      targetUsers: [],
      additionalUsers: cloned.userRoles.map((role) => role.name).filter(Boolean),
      otherUser: '',
      mainPurpose: cloned.objectives.purpose || '',
      additionalInfo: '',
      techStackMode: 'specified',
      techStackPreference: [
        cloned.technical.frontend,
        cloned.technical.backend,
        cloned.technical.database,
        cloned.technical.hosting,
        cloned.technical.languages,
      ].filter(Boolean).join(', '),
    });
    if (cloned.architecture || cloned.functionalRequirements.length > 0) {
      setAnalysis(projectToAnalysis(cloned));
      setAnalysisSource(cloned.architecture?.source || 'demo');
      setAnalysisProgress(createCompletedProjectAnalysisProgress());
      setStep(2);
    }
  }, [existingId, projects]);

  const toggleTargetUser = (label: string) => {
    setIdea((prev) => {
      const exists = prev.targetUsers.includes(label);
      const nextUsers = exists
        ? prev.targetUsers.filter((u) => u !== label)
        : [...prev.targetUsers, label];
      return {
        ...prev,
        targetUsers: nextUsers,
        otherUser: label === 'Other' && exists ? '' : prev.otherUser,
      };
    });
  };

  const addCustomUser = () => {
    const role = newUserRole.trim();
    if (!role) return;
    setIdea((prev) => {
      const exists = (prev.additionalUsers || []).some((item) => item.toLowerCase() === role.toLowerCase());
      return exists ? prev : { ...prev, additionalUsers: [...(prev.additionalUsers || []), role] };
    });
    setNewUserRole('');
  };

  const handleAnalyze = async (modeOverride?: AIMode) => {
    if (analysisRequestRef.current) return;
    const modeToUse = modeOverride || effectiveMode;
    if (idea.description.trim().length < 10) {
      setFormError('Please describe your project idea in a sentence or two (at least 10 characters).');
      return;
    }
    if (!idea.techStackMode) {
      setFormError('Choose whether you want to specify a technology stack or ask AI to recommend options.');
      return;
    }
    if (idea.techStackMode === 'specified' && !idea.techStackPreference?.trim()) {
      setFormError('Enter the technologies you want to use, or choose “Recommend options” for AI suggestions.');
      return;
    }
    setFormError('');
    analysisRequestRef.current = true;
    setIsAnalyzing(true);
    setAnalysis(createProjectAnalysisDraft(idea));
    setAnalysisSource(modeToUse);
    setAnalysisProgress(createProjectAnalysisProgress());
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const { source, sectionProgress } = await analyzeFullProjectIdea(idea, modeToUse, {
        onStatus: (section, progress) => {
          setAnalysisProgress((previous) => ({ ...previous, [section]: progress }));
        },
        onResult: (partialResult, _section, partial) => {
          setAnalysis((previous) => previous && partial
            ? mergeProjectAnalysis(previous, partial, idea)
            : partialResult);
          setStep(2);
        },
      });
      setAnalysisSource(source);
      setAnalysisProgress(sectionProgress);
      const completedCount = Object.values(sectionProgress).filter((item) => item.status === 'completed').length;
      const failedCount = Object.values(sectionProgress).filter((item) => item.status === 'failed').length;
      if (completedCount > 0) setStep(2);
      if (failedCount > 0) {
        pushToast({
          type: 'warning',
          title: `${failedCount} analysis section${failedCount === 1 ? '' : 's'} need a retry`,
          description: 'Completed sections are saved. Retry only the failed section from the review screen.',
        });
      } else {
        pushToast({
          type: 'success',
          title: source === 'live' ? 'AI analysis complete' : 'Demo analysis ready',
          description:
            source === 'live'
              ? 'All analysis sections are ready to review.'
              : 'Offline template generated. Switch to Live AI for tailored Gemini analysis.',
        });
      }
    } catch (err) {
      setStep(0);
      const message = err instanceof Error ? err.message : 'Unable to analyze your project right now.';
      setFormError(message);
      pushToast({
        type: 'error',
        title: 'Analysis failed',
        description: message,
      });
    } finally {
      analysisRequestRef.current = false;
      setIsAnalyzing(false);
    }
  };

  const handleRetryAnalysisSection = async (section: ProjectAnalysisSection) => {
    if (!analysis || retryRequestRef.current || analysisRequestRef.current) return;
    retryRequestRef.current = true;
    setRetryingSection(section);
    setAnalysisProgress((previous) => ({ ...previous, [section]: { status: 'generating' } }));
    try {
      const partial = await analyzeProjectSection(idea, section);
      setAnalysis((previous) => previous ? mergeProjectAnalysis(previous, partial, idea) : previous);
      setAnalysisProgress((previous) => ({ ...previous, [section]: { status: 'completed' } }));
      setStep(2);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Section analysis failed.';
      setAnalysisProgress((previous) => ({ ...previous, [section]: { status: 'failed', error: message } }));
    } finally {
      retryRequestRef.current = false;
      setRetryingSection(null);
    }
  };

  const handleGenerateSRS = async () => {
    if (!analysis) return;
    setStep(3);
    const finalizedProject = buildProjectFromAnalysis(
      baseProject,
      analysis,
      analysisSource,
      user?.name || ''
    );
    upsertProject(finalizedProject, `Analyzed project: ${finalizedProject.name}`);
    const doc = await generateDocumentFromProject(finalizedProject);
    if (doc) navigate(`/documents/${encodeURIComponent(doc.id)}`);
    else setStep(2);
  };

  const handleRegenerateField = async (
    field:
      | 'systemArchitecture'
      | 'frontendArchitecture'
      | 'backendArchitecture'
      | 'databaseNotes'
      | 'apiIntegrationsNotes'
      | 'authenticationRequirements'
      | 'deploymentSummary',
    label: string
  ) => {
    if (!analysis) return;
    setRegeneratingKey(field);
    try {
      const tempProject = buildProjectFromAnalysis(
        baseProject,
        analysis,
        analysisSource,
        user?.name || ''
      );
      const { content } = await regenerateSectionWithAI(
        label,
        analysis[field],
        `Keep it clear, beginner-friendly, specific to ${analysis.projectName}, and avoid overengineering.`,
        tempProject,
        effectiveMode
      );
      setAnalysis((prev) => (prev ? { ...prev, [field]: content.trim() } : prev));
      pushToast({ type: 'success', title: `${label} updated` });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not regenerate section',
        description: err instanceof Error ? err.message : 'Try again in a moment.',
      });
    } finally {
      setRegeneratingKey(null);
    }
  };

  const handleModeToggle = (next: AIMode) => {
    if (next === 'live' && !serverAIConfigured) {
      pushToast({
        type: 'warning',
        title: 'Live AI unavailable',
        description: 'Using Demo Mode because no server Gemini API key is configured.',
      });
      return;
    }
    updateSettings({ aiMode: next });
  };

  return (
    <DashboardShell
      title={existingId && baseProject.name ? baseProject.name : 'Create New SRS'}
      actions={
        <div className="inline-flex items-center rounded-xl border border-[#EBEAE6] bg-white p-1 dark:border-slate-500/75 dark:bg-slate-700">
          <button
            type="button"
            onClick={() => handleModeToggle('live')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
              effectiveMode === 'live'
                ? 'bg-[#FFF8EB] text-[#09192F] ring-1 ring-[#F7CE8A] dark:bg-amber-900/40 dark:text-amber-200 dark:ring-amber-700/60'
                : 'text-[#5B6472] hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Sparkles className="h-3 w-3 text-[#F59E0B]" />
            <span>Live AI</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeToggle('demo')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
              effectiveMode === 'demo'
                ? 'bg-[#F3F2EE] text-[#09192F] dark:bg-slate-600 dark:text-white'
                : 'text-[#5B6472] hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Demo Mode
          </button>
        </div>
      }
    >
      <div className="mb-5">
        <ProgressBar
          steps={STEPS}
          currentStep={step}
          onStepClick={(idx) => {
            if (idx === 0 && step !== 1) setStep(0);
            if (idx === 2 && analysis) setStep(2);
          }}
        />
      </div>

      {/* STEP 0: SIMPLE PROJECT IDEA INPUT */}
      {step === 0 && (
        <div className="mx-auto max-w-3xl rounded-2xl border border-[#EBEAE6] bg-white p-6 sm:p-8 dark:border-slate-600/80 dark:bg-[#2A374C]">
          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-[#09192F] dark:text-white">
              What do you want to build?
            </h2>
            <p className="mt-1.5 text-sm text-[#5B6472] dark:text-slate-400">
              Tell us about your software idea. Our AI will analyze it and create a complete Software Requirement Specification document for you.
            </p>
          </div>

          {formError && (
            <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 dark:border-red-700/70 dark:bg-red-900/40 dark:text-red-300">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
              {effectiveMode === 'live' && (
                <button
                  type="button"
                  onClick={() => {
                    updateSettings({ aiMode: 'demo' });
                    handleAnalyze('demo');
                  }}
                  className="shrink-0 rounded-lg bg-white px-2.5 py-1 font-semibold text-[#09192F] ring-1 ring-[#EBEAE6] hover:bg-[#F7F7F5] dark:bg-slate-700 dark:text-white dark:ring-slate-500/80"
                >
                  Try Demo Mode
                </button>
              )}
            </div>
          )}

          <div className="space-y-5">
            <div>
              <label htmlFor="idea-name" className="block text-xs font-semibold text-[#09192F] dark:text-slate-200">
                1. Project Name
              </label>
              <input
                id="idea-name"
                type="text"
                value={idea.projectName}
                onChange={(e) => setIdea({ ...idea, projectName: e.target.value })}
                placeholder="Example: College Management System"
                className={INPUT_CLS}
              />
            </div>

            <div>
              <label htmlFor="idea-desc" className="block text-xs font-semibold text-[#09192F] dark:text-slate-200">
                2. Describe Your Project <span className="text-[#F59E0B]">*</span>
              </label>
              <textarea
                id="idea-desc"
                rows={5}
                value={idea.description}
                onChange={(e) => {
                  setIdea({ ...idea, description: e.target.value });
                  if (formError) setFormError('');
                }}
                placeholder="Explain your project idea in simple words. What do you want to build?"
                className={TEXTAREA_CLS}
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#09192F] dark:text-slate-200">
                3. Who will use this application?
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {USER_OPTIONS.map((label) => {
                  const selected = idea.targetUsers.includes(label);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleTargetUser(label)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-[#F7CE8A] bg-[#FFF8EB] text-[#09192F] dark:border-amber-600 dark:bg-amber-900/40 dark:text-amber-100'
                          : 'border-[#EBEAE6] bg-[#F7F7F5] text-[#5B6472] hover:bg-white hover:text-[#09192F] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {selected && <Check className="h-3.5 w-3.5 text-[#F59E0B]" />}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
              {idea.targetUsers.includes('Other') && (
                <input
                  type="text"
                  value={idea.otherUser || ''}
                  onChange={(e) => setIdea({ ...idea, otherUser: e.target.value })}
                  placeholder="Specify other users (e.g., Doctors, Vendors, Parents)"
                  className={INPUT_CLS}
                />
              )}
              <div className="mt-3">
                <label htmlFor="idea-custom-role" className="block text-xs font-semibold text-[#09192F] dark:text-slate-200">
                  Add any other user roles
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="idea-custom-role"
                    type="text"
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomUser();
                      }
                    }}
                    placeholder="e.g., Parents, Lab Technicians, School Coordinators"
                    className={INPUT_CLS}
                  />
                  <button
                    type="button"
                    onClick={addCustomUser}
                    className="mt-1.5 inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-[#EBEAE6] px-3 text-xs font-semibold text-[#09192F] hover:bg-[#F7F7F5] dark:border-slate-500/75 dark:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
                {(idea.additionalUsers || []).length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(idea.additionalUsers || []).map((role) => (
                      <span key={role} className="inline-flex items-center gap-1 rounded-lg border border-[#F7CE8A] bg-[#FFF8EB] px-2.5 py-1 text-xs font-medium text-[#09192F] dark:text-amber-100">
                        {role}
                        <button
                          type="button"
                          onClick={() => setIdea((prev) => ({ ...prev, additionalUsers: (prev.additionalUsers || []).filter((item) => item !== role) }))}
                          aria-label={`Remove ${role}`}
                          className="rounded p-0.5 hover:bg-amber-100 dark:hover:bg-amber-800"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <fieldset>
              <legend className="block text-xs font-semibold text-[#09192F] dark:text-slate-200">
                4. Which technology stack should the SRS use?
              </legend>
              <p className="mt-1 text-xs text-[#5B6472] dark:text-slate-400">
                Your choice is carried into the SRS. AI only recommends a stack if you choose that option.
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {([
                  ['specified', 'I’ll specify the stack'],
                  ['recommend', 'Recommend options for me'],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={idea.techStackMode === value}
                    onClick={() => setIdea((prev) => ({ ...prev, techStackMode: value }))}
                    className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                      idea.techStackMode === value
                        ? 'border-[#F7CE8A] bg-[#FFF8EB] text-[#09192F] dark:border-amber-600 dark:bg-amber-900/40 dark:text-amber-100'
                        : 'border-[#EBEAE6] bg-[#F7F7F5] text-[#5B6472] hover:bg-white dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {idea.techStackMode === 'specified' && (
                <textarea
                  id="idea-tech-stack"
                  rows={2}
                  value={idea.techStackPreference || ''}
                  onChange={(e) => setIdea((prev) => ({ ...prev, techStackPreference: e.target.value }))}
                  placeholder="e.g., Raspberry Pi 5, Python, Flask, SQLite"
                  className={TEXTAREA_CLS}
                />
              )}
            </fieldset>

            <div>
              <label htmlFor="idea-purpose" className="block text-xs font-semibold text-[#09192F] dark:text-slate-200">
                5. What is the main purpose of this project?{' '}
                <span className="font-normal text-[#8C93A0]">(optional)</span>
              </label>
              <input
                id="idea-purpose"
                type="text"
                value={idea.mainPurpose || ''}
                onChange={(e) => setIdea({ ...idea, mainPurpose: e.target.value })}
                placeholder="e.g., Save time managing attendance and grades"
                className={INPUT_CLS}
              />
            </div>

            <div>
              <label htmlFor="idea-extra" className="block text-xs font-semibold text-[#09192F] dark:text-slate-200">
                6. Additional information{' '}
                <span className="font-normal text-[#8C93A0]">(optional)</span>
              </label>
              <textarea
                id="idea-extra"
                rows={3}
                value={idea.additionalInfo || ''}
                onChange={(e) => setIdea({ ...idea, additionalInfo: e.target.value })}
                placeholder="Anything else you want included, like deadlines, budget limits, or special goals."
                className={TEXTAREA_CLS}
              />
            </div>
          </div>

          <div className="mt-7 flex flex-col items-stretch justify-between gap-3 border-t border-[#EBEAE6] pt-5 sm:flex-row sm:items-center dark:border-slate-600/80">
            <span className="text-xs text-[#5B6472] dark:text-slate-400">
              {effectiveMode === 'live'
                ? 'Choose your own stack or explicitly ask Gemini for recommendations.'
                : 'Demo Mode active — generates an offline starter analysis with no API call.'}
            </span>
            <button
              type="button"
              onClick={() => handleAnalyze()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#09192F] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
            >
              <Sparkles className="h-4 w-4 text-[#F59E0B] dark:text-[#09192F]" />
              <span>Analyze My Project with AI</span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 1: AI ANALYSIS PROGRESS */}
      {step === 1 && (
        <div className="mx-auto max-w-xl rounded-2xl border border-[#EBEAE6] bg-white p-8 text-center sm:p-10 dark:border-slate-600/80 dark:bg-[#2A374C]">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF8EB] ring-1 ring-[#F7CE8A] dark:bg-amber-900/40 dark:ring-amber-700/60">
            <Sparkles className="h-8 w-8 animate-pulse text-[#F59E0B]" />
          </div>
          <h2 className="text-xl font-bold text-[#09192F] dark:text-white">
            Building your project analysis...
          </h2>
          <p className="mt-1.5 text-sm text-[#5B6472] dark:text-slate-400">
            {effectiveMode === 'live'
              ? 'Completed sections appear in the review as soon as Gemini returns them.'
              : 'Preparing your offline demo analysis and starter SRS structure.'}
          </p>
          <div className="mt-7 text-left">
            <AnalysisProgress
              progress={analysisProgress}
              onRetry={handleRetryAnalysisSection}
              retryingSection={retryingSection}
            />
          </div>
        </div>
      )}

      {/* STEP 2: SIMPLIFIED REVIEW & CONFIRMATION */}
      {step === 2 && analysis && (
        <ProjectReviewStep
          analysis={analysis}
          source={analysisSource}
          sectionProgress={analysisProgress}
          retryingSection={retryingSection}
          onRetrySection={handleRetryAnalysisSection}
          analysisBusy={isAnalyzing || retryingSection !== null}
          regeneratingKey={regeneratingKey}
          onChange={setAnalysis}
          onBackToIdea={() => setStep(0)}
          onGenerateSRS={handleGenerateSRS}
          onRegenerateField={handleRegenerateField}
        />
      )}

      {/* STEP 3: BRIEF REDIRECT STATE */}
      {step === 3 && (
        <div className="mx-auto max-w-md rounded-2xl border border-[#EBEAE6] bg-white p-8 text-center dark:border-slate-600/80 dark:bg-[#2A374C]">
          <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-[#2B7A3E] dark:text-emerald-400" />
          <h2 className="text-lg font-bold text-[#09192F] dark:text-white">
            Building your SRS document...
          </h2>
        </div>
      )}
    </DashboardShell>
  );
}
