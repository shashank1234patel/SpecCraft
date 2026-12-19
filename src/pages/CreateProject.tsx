import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Cpu,
  Edit3,
  FileText,
  HelpCircle,
  Info,
  Layers,
  ListChecks,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DashboardShell } from '../components/DashboardShell';
import { ProgressBar } from '../components/ProgressBar';
import { useApp } from '../context/AppContext';
import { analyzeFullProjectIdea, regenerateSectionWithAI } from '../services/aiService';
import type {
  AIMode,
  FullProjectAnalysis,
  FullProjectIdeaInput,
  PriorityLevel,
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

const ANALYSIS_STAGES = [
  'Understanding your project idea and goals',
  'Identifying user roles, permissions, and key features',
  'Selecting the best-fit technology stack for your project',
  'Writing functional, non-functional, and security requirements',
];

type ReviewTab = 'overview' | 'tech' | 'requirements' | 'architecture';

const INPUT_CLS =
  'mt-1.5 h-10 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm text-[#09192F] placeholder:text-[#8C93A0] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500';
const COMPACT_INPUT_CLS =
  'h-9 w-full rounded-xl border border-[#EBEAE6] bg-white px-3 text-xs text-[#09192F] placeholder:text-[#8C93A0] focus:border-[#09192F]/40 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white';
const TEXTAREA_CLS =
  'mt-1.5 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3.5 text-sm text-[#09192F] placeholder:text-[#8C93A0] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500';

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
  const [reviewTab, setReviewTab] = useState<ReviewTab>('overview');

  // Step 1 — Simple beginner-friendly inputs ONLY
  const [idea, setIdea] = useState<FullProjectIdeaInput>({
    projectName: '',
    description: '',
    targetUsers: [],
    otherUser: '',
    mainPurpose: '',
    additionalInfo: '',
  });
  const [formError, setFormError] = useState('');

  // Step 2 — Analysis loading state
  const [stageIndex, setStageIndex] = useState(0);

  // Step 3 — Generated / Editable review state
  const [analysis, setAnalysis] = useState<FullProjectAnalysis | null>(null);
  const [analysisSource, setAnalysisSource] = useState<AIMode>('demo');
  const [editingTechId, setEditingTechId] = useState<string | null>(null);
  const [regeneratingKey, setRegeneratingKey] = useState<string | null>(null);

  // Quick add inputs in Review step
  const [newObjective, setNewObjective] = useState('');
  const [newFeature, setNewFeature] = useState('');
  const [newScopeIn, setNewScopeIn] = useState('');
  const [newScopeOut, setNewScopeOut] = useState('');
  const [newSecurity, setNewSecurity] = useState('');
  const [newEnhancement, setNewEnhancement] = useState('');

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
      otherUser: '',
      mainPurpose: cloned.objectives.purpose || '',
      additionalInfo: '',
    });
    if (cloned.architecture || cloned.functionalRequirements.length > 0) {
      setAnalysis(projectToAnalysis(cloned));
      setAnalysisSource(cloned.architecture?.source || 'demo');
      setStep(2);
    }
  }, [existingId, projects]);

  // Animate progress checklist while analyzing
  useEffect(() => {
    if (step !== 1) return;
    setStageIndex(0);
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev < ANALYSIS_STAGES.length - 1 ? prev + 1 : prev));
    }, 1100);
    return () => window.clearInterval(timer);
  }, [step]);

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

  const handleAnalyze = async (modeOverride?: AIMode) => {
    const modeToUse = modeOverride || effectiveMode;
    if (idea.description.trim().length < 10) {
      setFormError('Please describe your project idea in a sentence or two (at least 10 characters).');
      return;
    }
    setFormError('');
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const { result, source } = await analyzeFullProjectIdea(idea, modeToUse);
      setAnalysis(result);
      setAnalysisSource(source);
      setEditingTechId(null);
      setReviewTab('overview');
      setStep(2);
      pushToast({
        type: 'success',
        title: source === 'live' ? 'AI analysis complete' : 'Demo analysis ready',
        description:
          source === 'live'
            ? 'Review your recommended tech stack and requirements.'
            : 'Offline template generated. Switch to Live AI for tailored Gemini analysis.',
      });
    } catch (err) {
      setStep(0);
      const message = err instanceof Error ? err.message : 'Unable to analyze your project right now.';
      setFormError(message);
      pushToast({
        type: 'error',
        title: 'Analysis failed',
        description: message,
      });
    }
  };

  const handleGenerateSRS = () => {
    if (!analysis) return;
    setStep(3);
    const finalizedProject = buildProjectFromAnalysis(
      baseProject,
      analysis,
      analysisSource,
      user?.name || ''
    );
    upsertProject(finalizedProject, `Analyzed project: ${finalizedProject.name}`);
    const doc = generateDocumentFromProject(finalizedProject);
    navigate(`/documents/${encodeURIComponent(doc.id)}`);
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

  const addSimpleListItem = (
    field: 'objectives' | 'mainFeatures' | 'scopeIncluded' | 'scopeExcluded' | 'securityRequirements' | 'futureEnhancements',
    value: string,
    clear: () => void
  ) => {
    const trimmed = value.trim();
    if (!trimmed || !analysis) return;
    setAnalysis({ ...analysis, [field]: [...analysis[field], trimmed] });
    clear();
  };

  const removeSimpleListItem = (
    field: 'objectives' | 'mainFeatures' | 'scopeIncluded' | 'scopeExcluded' | 'securityRequirements' | 'futureEnhancements',
    index: number
  ) => {
    if (!analysis) return;
    setAnalysis({ ...analysis, [field]: analysis[field].filter((_, i) => i !== index) });
  };

  const updateRecommendation = (id: string, patch: Partial<TechRecommendationItem>) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      recommendations: analysis.recommendations.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const addRecommendation = () => {
    if (!analysis) return;
    const newId = makeId('tech');
    setAnalysis({
      ...analysis,
      recommendations: [
        ...analysis.recommendations,
        {
          id: newId,
          layer: 'Additional Tool',
          technology: '',
          purpose: '',
          whySelected: '',
          essential: 'Optional',
          simplerAlternative: '',
        },
      ],
    });
    setEditingTechId(newId);
  };

  const removeRecommendation = (id: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      recommendations: analysis.recommendations.filter((r) => r.id !== id),
    });
    if (editingTechId === id) setEditingTechId(null);
  };

  const addRole = () => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      userRoles: [
        ...analysis.userRoles,
        { name: '', responsibilities: '', permissions: '' },
      ],
    });
  };

  const addFR = () => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      functionalRequirements: [
        ...analysis.functionalRequirements,
        {
          title: '',
          description: 'The system shall ',
          priority: 'Medium',
          userRole: analysis.userRoles[0]?.name || 'All Users',
          expectedResult: '',
        },
      ],
    });
  };

  const addNFR = () => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      nonFunctionalRequirements: [
        ...analysis.nonFunctionalRequirements,
        { category: 'Performance', description: '', metric: '' },
      ],
    });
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
        <div className="inline-flex items-center rounded-xl border border-[#EBEAE6] bg-white p-1 dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => handleModeToggle('live')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
              effectiveMode === 'live'
                ? 'bg-[#FFF8EB] text-[#09192F] ring-1 ring-[#F7CE8A] dark:bg-amber-950/60 dark:text-amber-200 dark:ring-amber-700/60'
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
                ? 'bg-[#F3F2EE] text-[#09192F] dark:bg-slate-700 dark:text-white'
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
        <div className="mx-auto max-w-3xl rounded-2xl border border-[#EBEAE6] bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#111827]">
          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-[#09192F] dark:text-white">
              What do you want to build?
            </h2>
            <p className="mt-1.5 text-sm text-[#5B6472] dark:text-slate-400">
              Tell us about your software idea. Our AI will analyze it and create a complete Software Requirement Specification document for you.
            </p>
          </div>

          {formError && (
            <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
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
                  className="shrink-0 rounded-lg bg-white px-2.5 py-1 font-semibold text-[#09192F] ring-1 ring-[#EBEAE6] hover:bg-[#F7F7F5] dark:bg-slate-800 dark:text-white dark:ring-slate-700"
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
                          ? 'border-[#F7CE8A] bg-[#FFF8EB] text-[#09192F] dark:border-amber-600 dark:bg-amber-950/50 dark:text-amber-100'
                          : 'border-[#EBEAE6] bg-[#F7F7F5] text-[#5B6472] hover:bg-white hover:text-[#09192F] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white'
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
            </div>

            <div>
              <label htmlFor="idea-purpose" className="block text-xs font-semibold text-[#09192F] dark:text-slate-200">
                4. What is the main purpose of this project?{' '}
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
                5. Additional information{' '}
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

          <div className="mt-7 flex flex-col items-stretch justify-between gap-3 border-t border-[#EBEAE6] pt-5 sm:flex-row sm:items-center dark:border-slate-800">
            <span className="text-xs text-[#5B6472] dark:text-slate-400">
              {effectiveMode === 'live'
                ? 'No technical choices needed — Gemini AI recommends your stack automatically.'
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
        <div className="mx-auto max-w-xl rounded-2xl border border-[#EBEAE6] bg-white p-8 text-center sm:p-10 dark:border-slate-800 dark:bg-[#111827]">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF8EB] ring-1 ring-[#F7CE8A] dark:bg-amber-950/50 dark:ring-amber-700/60">
            <Sparkles className="h-8 w-8 animate-pulse text-[#F59E0B]" />
          </div>
          <h2 className="text-xl font-bold text-[#09192F] dark:text-white">
            Analyzing your project idea...
          </h2>
          <p className="mt-1.5 text-sm text-[#5B6472] dark:text-slate-400">
            {effectiveMode === 'live'
              ? 'SpecCraft AI is acting as your software architect to plan the best stack and requirements.'
              : 'Preparing your offline demo analysis and starter SRS structure.'}
          </p>

          <div className="mt-7 space-y-2.5 text-left">
            {ANALYSIS_STAGES.map((label, idx) => {
              const isDone = idx < stageIndex;
              const isCurrent = idx === stageIndex;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-xs font-medium transition-colors ${
                    isCurrent
                      ? 'border-[#F7CE8A] bg-[#FFF8EB] text-[#09192F] dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-100'
                      : isDone
                      ? 'border-[#D4ECD9] bg-[#F2FBF4] text-[#2B7A3E] dark:border-emerald-900/50 dark:bg-emerald-950/25 dark:text-emerald-300'
                      : 'border-[#EBEAE6] bg-[#F7F7F5] text-[#8C93A0] dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-500'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2B7A3E] dark:text-emerald-400" />
                  ) : isCurrent ? (
                    <RefreshCw className="h-4 w-4 shrink-0 animate-spin text-[#F59E0B]" />
                  ) : (
                    <span className="h-4 w-4 shrink-0 rounded-full border border-[#D7D5CE] dark:border-slate-600" />
                  )}
                  <span>{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 2: SMART REVIEW & CONFIRMATION */}
      {step === 2 && analysis && (
        <div className="space-y-5">
          {/* Honest source banner + primary actions */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#EBEAE6] bg-white p-5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#111827]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                    analysisSource === 'live'
                      ? 'border-[#D4ECD9] bg-[#F2FBF4] text-[#2B7A3E] dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
                      : 'border-[#F7CE8A] bg-[#FFF8EB] text-[#9A5B00] dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200'
                  }`}
                >
                  {analysisSource === 'live' ? (
                    <Sparkles className="h-3 w-3" />
                  ) : (
                    <Info className="h-3 w-3" />
                  )}
                  {analysisSource === 'live'
                    ? 'Live Gemini AI Analysis'
                    : 'Demo Mode (Offline Sample)'}
                </span>
                <span className="text-xs text-[#5B6472] dark:text-slate-400">
                  {analysis.projectType} · {analysis.category}
                </span>
              </div>
              <h2 className="mt-2 truncate text-xl font-bold text-[#09192F] dark:text-white">
                {analysis.projectName}
              </h2>
              <p className="mt-0.5 text-xs text-[#5B6472] dark:text-slate-400">
                Review or edit anything below before generating your complete SRS document.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setStep(0)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EBEAE6] bg-white px-4 py-2.5 text-xs font-semibold text-[#09192F] transition-colors hover:bg-[#F3F2EE] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Edit Idea</span>
              </button>
              <button
                type="button"
                onClick={handleGenerateSRS}
                className="inline-flex items-center gap-2 rounded-xl bg-[#09192F] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Generate Complete SRS Document</span>
              </button>
            </div>
          </div>

          {/* Horizontal Review Tabs */}
          <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-[#EBEAE6] bg-white p-1.5 dark:border-slate-800 dark:bg-[#111827]">
            {[
              { id: 'overview' as ReviewTab, label: 'Overview & Users', icon: Users },
              {
                id: 'tech' as ReviewTab,
                label: `Tech Stack (${analysis.recommendations.length})`,
                icon: Cpu,
              },
              {
                id: 'requirements' as ReviewTab,
                label: `Requirements (${analysis.functionalRequirements.length + analysis.nonFunctionalRequirements.length})`,
                icon: ListChecks,
              },
              { id: 'architecture' as ReviewTab, label: 'Architecture & Security', icon: ShieldCheck },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = reviewTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReviewTab(tab.id)}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#FFF8EB] text-[#09192F] ring-1 ring-[#F7CE8A] dark:bg-amber-950/50 dark:text-amber-100 dark:ring-amber-700/60'
                      : 'text-[#5B6472] hover:bg-[#F7F7F5] hover:text-[#09192F] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: OVERVIEW & USERS */}
          {reviewTab === 'overview' && (
            <div className="space-y-5">
              {/* Alerts: Conflicts / Follow-up Questions */}
              {analysis.conflictsDetected.length > 0 && (
                <div className="rounded-2xl border border-[#F7CE8A] bg-[#FFF8EB] p-4 dark:border-amber-700/60 dark:bg-amber-950/30">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#9A5B00] dark:text-amber-200">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Points to double-check</span>
                  </div>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#5B4520] dark:text-amber-100/90">
                    {analysis.conflictsDetected.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111827]">
                  <h3 className="text-sm font-bold text-[#09192F] dark:text-white">
                    Project Summary
                  </h3>
                  <div className="mt-4 space-y-3.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5B6472] dark:text-slate-400">
                        Project Name
                      </label>
                      <input
                        type="text"
                        value={analysis.projectName}
                        onChange={(e) => setAnalysis({ ...analysis, projectName: e.target.value })}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5B6472] dark:text-slate-400">
                        Overview
                      </label>
                      <textarea
                        rows={3}
                        value={analysis.overview}
                        onChange={(e) => setAnalysis({ ...analysis, overview: e.target.value })}
                        className={TEXTAREA_CLS}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5B6472] dark:text-slate-400">
                        Main Purpose
                      </label>
                      <input
                        type="text"
                        value={analysis.purpose}
                        onChange={(e) => setAnalysis({ ...analysis, purpose: e.target.value })}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5B6472] dark:text-slate-400">
                        Target Users
                      </label>
                      <input
                        type="text"
                        value={analysis.targetAudience}
                        onChange={(e) => setAnalysis({ ...analysis, targetAudience: e.target.value })}
                        className={INPUT_CLS}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-5">
                  <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111827]">
                    <h3 className="text-sm font-bold text-[#09192F] dark:text-white">
                      Objectives
                    </h3>
                    <div className="mt-3 flex gap-2">
                      <input
                        type="text"
                        value={newObjective}
                        onChange={(e) => setNewObjective(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addSimpleListItem('objectives', newObjective, () => setNewObjective(''));
                          }
                        }}
                        placeholder="Add an objective"
                        className={COMPACT_INPUT_CLS}
                      />
                      <button
                        type="button"
                        onClick={() => addSimpleListItem('objectives', newObjective, () => setNewObjective(''))}
                        className="rounded-xl bg-[#09192F] px-3.5 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
                      >
                        Add
                      </button>
                    </div>
                    <ul className="mt-3 space-y-1.5">
                      {analysis.objectives.map((obj, idx) => (
                        <li
                          key={idx}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3 py-2 text-xs text-[#09192F] dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
                        >
                          <span>{obj}</span>
                          <button
                            type="button"
                            onClick={() => removeSimpleListItem('objectives', idx)}
                            className="text-[#8C93A0] hover:text-red-600"
                            aria-label="Remove objective"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111827]">
                    <h3 className="text-sm font-bold text-[#09192F] dark:text-white">
                      Main Features
                    </h3>
                    <div className="mt-3 flex gap-2">
                      <input
                        type="text"
                        value={newFeature}
                        onChange={(e) => setNewFeature(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addSimpleListItem('mainFeatures', newFeature, () => setNewFeature(''));
                          }
                        }}
                        placeholder="Add a key feature"
                        className={COMPACT_INPUT_CLS}
                      />
                      <button
                        type="button"
                        onClick={() => addSimpleListItem('mainFeatures', newFeature, () => setNewFeature(''))}
                        className="rounded-xl bg-[#09192F] px-3.5 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
                      >
                        Add
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {analysis.mainFeatures.map((feat, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4ECD9] bg-[#F2FBF4] px-3 py-1.5 text-xs font-medium text-[#09192F] dark:border-emerald-900/50 dark:bg-emerald-950/25 dark:text-emerald-100"
                        >
                          <span>{feat}</span>
                          <button
                            type="button"
                            onClick={() => removeSimpleListItem('mainFeatures', idx)}
                            className="text-[#5B6472] hover:text-red-600"
                            aria-label="Remove feature"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* User Roles & Permissions */}
              <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111827]">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#09192F] dark:text-white">
                    User Roles & Permissions
                  </h3>
                  <button
                    type="button"
                    onClick={addRole}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#EBEAE6] bg-white px-3 py-1.5 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Role</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {analysis.userRoles.map((role, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3.5 dark:border-slate-700 dark:bg-slate-800/50"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={role.name}
                          onChange={(e) => {
                            const next = [...analysis.userRoles];
                            next[idx] = { ...next[idx], name: e.target.value };
                            setAnalysis({ ...analysis, userRoles: next });
                          }}
                          placeholder="Role name (e.g., Student)"
                          className={`${COMPACT_INPUT_CLS} font-semibold`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setAnalysis({
                              ...analysis,
                              userRoles: analysis.userRoles.filter((_, i) => i !== idx),
                            })
                          }
                          className="rounded-lg p-1.5 text-[#8C93A0] hover:bg-red-50 hover:text-red-600"
                          aria-label="Remove role"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={role.responsibilities}
                        onChange={(e) => {
                          const next = [...analysis.userRoles];
                          next[idx] = { ...next[idx], responsibilities: e.target.value };
                          setAnalysis({ ...analysis, userRoles: next });
                        }}
                        placeholder="What they do"
                        className={COMPACT_INPUT_CLS}
                      />
                      <input
                        type="text"
                        value={role.permissions}
                        onChange={(e) => {
                          const next = [...analysis.userRoles];
                          next[idx] = { ...next[idx], permissions: e.target.value };
                          setAnalysis({ ...analysis, userRoles: next });
                        }}
                        placeholder="What they are allowed to access"
                        className={COMPACT_INPUT_CLS}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Scope In / Out */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
                  <h3 className="text-sm font-bold text-[#09192F] dark:text-white">In Scope</h3>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={newScopeIn}
                      onChange={(e) => setNewScopeIn(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSimpleListItem('scopeIncluded', newScopeIn, () => setNewScopeIn(''));
                        }
                      }}
                      placeholder="Add included item"
                      className={COMPACT_INPUT_CLS}
                    />
                    <button
                      type="button"
                      onClick={() => addSimpleListItem('scopeIncluded', newScopeIn, () => setNewScopeIn(''))}
                      className="rounded-xl bg-[#09192F] px-3.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]"
                    >
                      Add
                    </button>
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {analysis.scopeIncluded.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#D4ECD9] bg-[#F2FBF4] px-3 py-2 text-xs text-[#09192F] dark:border-emerald-900/50 dark:bg-emerald-950/25 dark:text-slate-100"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => removeSimpleListItem('scopeIncluded', idx)}
                          className="text-[#8C93A0] hover:text-red-600"
                          aria-label="Remove scope item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
                  <h3 className="text-sm font-bold text-[#09192F] dark:text-white">Out of Scope</h3>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={newScopeOut}
                      onChange={(e) => setNewScopeOut(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSimpleListItem('scopeExcluded', newScopeOut, () => setNewScopeOut(''));
                        }
                      }}
                      placeholder="Add excluded item"
                      className={COMPACT_INPUT_CLS}
                    />
                    <button
                      type="button"
                      onClick={() => addSimpleListItem('scopeExcluded', newScopeOut, () => setNewScopeOut(''))}
                      className="rounded-xl bg-[#09192F] px-3.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]"
                    >
                      Add
                    </button>
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {analysis.scopeExcluded.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3 py-2 text-xs text-[#09192F] dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => removeSimpleListItem('scopeExcluded', idx)}
                          className="text-[#8C93A0] hover:text-red-600"
                          aria-label="Remove exclusion"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Assumptions & Follow-up Questions */}
              {(analysis.assumptions.length > 0 || analysis.followUpQuestions.length > 0) && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {analysis.assumptions.length > 0 && (
                    <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#09192F] dark:text-white">
                        <Info className="h-4 w-4 text-[#F59E0B]" />
                        <span>Assumptions</span>
                      </div>
                      <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs text-[#5B6472] dark:text-slate-400">
                        {analysis.assumptions.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {analysis.followUpQuestions.length > 0 && (
                    <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#09192F] dark:text-white">
                        <HelpCircle className="h-4 w-4 text-[#F59E0B]" />
                        <span>Questions to confirm later</span>
                      </div>
                      <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs text-[#5B6472] dark:text-slate-400">
                        {analysis.followUpQuestions.map((q, i) => (
                          <li key={i}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SMART TECHNICAL RECOMMENDATIONS */}
          {reviewTab === 'tech' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EBEAE6] bg-white px-5 py-4 dark:border-slate-800 dark:bg-[#111827]">
                <div>
                  <h3 className="text-sm font-bold text-[#09192F] dark:text-white">
                    AI-Recommended Technology Stack
                  </h3>
                  <p className="mt-0.5 text-xs text-[#5B6472] dark:text-slate-400">
                    Selected automatically for this project. Keep these defaults or click Edit to swap any choice.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addRecommendation}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#EBEAE6] bg-white px-3.5 py-2 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Technology</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {analysis.recommendations.map((rec) => {
                  const isEditing = editingTechId === rec.id;
                  return (
                    <div
                      key={rec.id}
                      className="rounded-2xl border border-[#EBEAE6] bg-white p-5 transition-colors dark:border-slate-800 dark:bg-[#111827]"
                    >
                      {isEditing ? (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={rec.layer}
                              onChange={(e) => updateRecommendation(rec.id, { layer: e.target.value })}
                              placeholder="Layer (e.g., Frontend)"
                              className={COMPACT_INPUT_CLS}
                            />
                            <select
                              value={rec.essential}
                              onChange={(e) =>
                                updateRecommendation(rec.id, {
                                  essential: e.target.value === 'Optional' ? 'Optional' : 'Essential',
                                })
                              }
                              className={COMPACT_INPUT_CLS}
                            >
                              <option value="Essential">Essential</option>
                              <option value="Optional">Optional</option>
                            </select>
                          </div>
                          <input
                            type="text"
                            value={rec.technology}
                            onChange={(e) => updateRecommendation(rec.id, { technology: e.target.value })}
                            placeholder="Recommended technology"
                            className={`${COMPACT_INPUT_CLS} font-semibold`}
                          />
                          <input
                            type="text"
                            value={rec.purpose}
                            onChange={(e) => updateRecommendation(rec.id, { purpose: e.target.value })}
                            placeholder="What purpose it serves"
                            className={COMPACT_INPUT_CLS}
                          />
                          <textarea
                            rows={2}
                            value={rec.whySelected}
                            onChange={(e) => updateRecommendation(rec.id, { whySelected: e.target.value })}
                            placeholder="Why this fits your project"
                            className="w-full rounded-xl border border-[#EBEAE6] bg-white p-2.5 text-xs text-[#09192F] focus:border-[#09192F]/40 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            value={rec.simplerAlternative}
                            onChange={(e) =>
                              updateRecommendation(rec.id, { simplerAlternative: e.target.value })
                            }
                            placeholder="Simpler alternative (optional)"
                            className={COMPACT_INPUT_CLS}
                          />
                          <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => removeRecommendation(rec.id)}
                              className="mr-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Remove</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTechId(null)}
                              className="rounded-xl bg-[#09192F] px-3.5 py-1.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]"
                            >
                              Done
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wide text-[#5B6472] dark:text-slate-400">
                                  {rec.layer}
                                </span>
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                                    rec.essential === 'Essential'
                                      ? 'bg-[#E5F6E9] text-[#2B7A3E] dark:bg-emerald-900/40 dark:text-emerald-300'
                                      : 'bg-[#FFF8EB] text-[#9A5B00] dark:bg-amber-950/50 dark:text-amber-200'
                                  }`}
                                >
                                  {rec.essential}
                                </span>
                              </div>
                              <h4 className="mt-1.5 text-base font-bold text-[#09192F] dark:text-white">
                                {rec.technology || 'Not specified'}
                              </h4>
                            </div>
                            <button
                              type="button"
                              onClick={() => setEditingTechId(rec.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#EBEAE6] bg-[#F7F7F5] px-2.5 py-1 text-[11px] font-semibold text-[#09192F] hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>Edit</span>
                            </button>
                          </div>

                          <p className="mt-2.5 text-xs text-[#09192F] dark:text-slate-200">
                            {rec.purpose}
                          </p>

                          <div className="mt-3 space-y-1.5 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50">
                            <p className="text-[#5B6472] dark:text-slate-300">
                              <strong className="text-[#09192F] dark:text-white">Why AI selected it:</strong>{' '}
                              {rec.whySelected}
                            </p>
                            {rec.simplerAlternative && (
                              <p className="text-[#5B6472] dark:text-slate-400">
                                <strong className="text-[#09192F] dark:text-slate-200">Simpler alternative:</strong>{' '}
                                {rec.simplerAlternative}
                              </p>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: REQUIREMENTS */}
          {reviewTab === 'requirements' && (
            <div className="space-y-5">
              {/* Functional Requirements */}
              <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111827]">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#09192F] dark:text-white">
                      Functional Requirements ({analysis.functionalRequirements.length})
                    </h3>
                    <p className="text-xs text-[#5B6472] dark:text-slate-400">
                      What the software must do for its users.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addFR}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#EBEAE6] bg-white px-3 py-1.5 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {analysis.functionalRequirements.map((fr, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3.5 dark:border-slate-700 dark:bg-slate-800/50"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-white px-2 py-1 font-mono text-[11px] font-bold text-[#09192F] ring-1 ring-[#EBEAE6] dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700">
                          FR-{String(idx + 1).padStart(3, '0')}
                        </span>
                        <input
                          type="text"
                          value={fr.title}
                          onChange={(e) => {
                            const next = [...analysis.functionalRequirements];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setAnalysis({ ...analysis, functionalRequirements: next });
                          }}
                          placeholder="Requirement title"
                          className="h-9 min-w-[180px] flex-1 rounded-xl border border-[#EBEAE6] bg-white px-3 text-xs font-semibold text-[#09192F] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <select
                          value={fr.priority}
                          onChange={(e) => {
                            const next = [...analysis.functionalRequirements];
                            next[idx] = { ...next[idx], priority: e.target.value as PriorityLevel };
                            setAnalysis({ ...analysis, functionalRequirements: next });
                          }}
                          className="h-9 rounded-xl border border-[#EBEAE6] bg-white px-2.5 text-xs text-[#09192F] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        >
                          <option value="High">High</option>
                          <option value="Medium">Medium</option>
                          <option value="Low">Low</option>
                        </select>
                        <input
                          type="text"
                          value={fr.userRole}
                          onChange={(e) => {
                            const next = [...analysis.functionalRequirements];
                            next[idx] = { ...next[idx], userRole: e.target.value };
                            setAnalysis({ ...analysis, functionalRequirements: next });
                          }}
                          placeholder="Role"
                          className="h-9 w-32 rounded-xl border border-[#EBEAE6] bg-white px-2.5 text-xs text-[#09192F] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setAnalysis({
                              ...analysis,
                              functionalRequirements: analysis.functionalRequirements.filter((_, i) => i !== idx),
                            })
                          }
                          className="rounded-lg p-1.5 text-[#8C93A0] hover:bg-red-50 hover:text-red-600"
                          aria-label="Remove requirement"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={fr.description}
                        onChange={(e) => {
                          const next = [...analysis.functionalRequirements];
                          next[idx] = { ...next[idx], description: e.target.value };
                          setAnalysis({ ...analysis, functionalRequirements: next });
                        }}
                        placeholder="Describe what the system shall do"
                        className="mt-2 w-full rounded-xl border border-[#EBEAE6] bg-white p-2.5 text-xs text-[#09192F] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Non-Functional Requirements */}
              <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111827]">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#09192F] dark:text-white">
                      Non-Functional Requirements ({analysis.nonFunctionalRequirements.length})
                    </h3>
                    <p className="text-xs text-[#5B6472] dark:text-slate-400">
                      Speed, security, reliability, and usability standards.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addNFR}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#EBEAE6] bg-white px-3 py-1.5 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {analysis.nonFunctionalRequirements.map((nfr, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-2 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3.5 md:grid-cols-[140px_1fr_1fr_auto] md:items-center dark:border-slate-700 dark:bg-slate-800/50"
                    >
                      <input
                        type="text"
                        value={nfr.category}
                        onChange={(e) => {
                          const next = [...analysis.nonFunctionalRequirements];
                          next[idx] = { ...next[idx], category: e.target.value };
                          setAnalysis({ ...analysis, nonFunctionalRequirements: next });
                        }}
                        placeholder="Category"
                        className={`${COMPACT_INPUT_CLS} font-semibold`}
                      />
                      <input
                        type="text"
                        value={nfr.description}
                        onChange={(e) => {
                          const next = [...analysis.nonFunctionalRequirements];
                          next[idx] = { ...next[idx], description: e.target.value };
                          setAnalysis({ ...analysis, nonFunctionalRequirements: next });
                        }}
                        placeholder="Quality requirement"
                        className={COMPACT_INPUT_CLS}
                      />
                      <input
                        type="text"
                        value={nfr.metric}
                        onChange={(e) => {
                          const next = [...analysis.nonFunctionalRequirements];
                          next[idx] = { ...next[idx], metric: e.target.value };
                          setAnalysis({ ...analysis, nonFunctionalRequirements: next });
                        }}
                        placeholder="Measurable target"
                        className={COMPACT_INPUT_CLS}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setAnalysis({
                            ...analysis,
                            nonFunctionalRequirements: analysis.nonFunctionalRequirements.filter((_, i) => i !== idx),
                          })
                        }
                        className="rounded-lg p-1.5 text-[#8C93A0] hover:bg-red-50 hover:text-red-600"
                        aria-label="Remove non-functional requirement"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ARCHITECTURE & SECURITY */}
          {reviewTab === 'architecture' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {(
                  [
                    { key: 'systemArchitecture', label: 'System Architecture' },
                    { key: 'frontendArchitecture', label: 'Frontend Architecture' },
                    { key: 'backendArchitecture', label: 'Backend Architecture' },
                    { key: 'databaseNotes', label: 'Database Design Notes' },
                    { key: 'apiIntegrationsNotes', label: 'APIs & Integrations' },
                    { key: 'authenticationRequirements', label: 'Authentication & Login' },
                    { key: 'deploymentSummary', label: 'Deployment & Hosting' },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.key}
                    className={`rounded-2xl border border-[#EBEAE6] bg-white p-5 dark:border-slate-800 dark:bg-[#111827] ${
                      item.key === 'systemArchitecture' ? 'md:col-span-2' : ''
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h4 className="inline-flex items-center gap-1.5 text-xs font-bold text-[#09192F] dark:text-white">
                        <Layers className="h-3.5 w-3.5 text-[#F59E0B]" />
                        <span>{item.label}</span>
                      </h4>
                      <button
                        type="button"
                        disabled={regeneratingKey === item.key}
                        onClick={() => handleRegenerateField(item.key, item.label)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#EBEAE6] bg-[#F7F7F5] px-2.5 py-1 text-[11px] font-semibold text-[#09192F] hover:bg-white disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${regeneratingKey === item.key ? 'animate-spin' : ''}`}
                        />
                        <span>Regenerate</span>
                      </button>
                    </div>
                    <textarea
                      rows={item.key === 'systemArchitecture' ? 3 : 2}
                      value={analysis[item.key]}
                      onChange={(e) => setAnalysis({ ...analysis, [item.key]: e.target.value })}
                      className={TEXTAREA_CLS}
                    />
                  </div>
                ))}
              </div>

              {/* Security Requirements */}
              <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111827]">
                <h3 className="text-sm font-bold text-[#09192F] dark:text-white">
                  Security Requirements
                </h3>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={newSecurity}
                    onChange={(e) => setNewSecurity(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSimpleListItem('securityRequirements', newSecurity, () => setNewSecurity(''));
                      }
                    }}
                    placeholder="Add a security control"
                    className={COMPACT_INPUT_CLS}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addSimpleListItem('securityRequirements', newSecurity, () => setNewSecurity(''))
                    }
                    className="rounded-xl bg-[#09192F] px-3.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]"
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {analysis.securityRequirements.map((sec, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3 py-2 text-xs text-[#09192F] dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200"
                    >
                      <span>{sec}</span>
                      <button
                        type="button"
                        onClick={() => removeSimpleListItem('securityRequirements', idx)}
                        className="text-[#8C93A0] hover:text-red-600"
                        aria-label="Remove security requirement"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Environment & Future Enhancements */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
                  <h3 className="text-sm font-bold text-[#09192F] dark:text-white">
                    Hardware & Software Requirements
                  </h3>
                  <div className="mt-3 space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5B6472] dark:text-slate-400">
                        Hardware
                      </label>
                      <input
                        type="text"
                        value={analysis.hardwareRequirements}
                        onChange={(e) => setAnalysis({ ...analysis, hardwareRequirements: e.target.value })}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5B6472] dark:text-slate-400">
                        Software
                      </label>
                      <input
                        type="text"
                        value={analysis.softwareRequirements}
                        onChange={(e) => setAnalysis({ ...analysis, softwareRequirements: e.target.value })}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5B6472] dark:text-slate-400">
                        Browsers
                      </label>
                      <input
                        type="text"
                        value={analysis.browserSupport}
                        onChange={(e) => setAnalysis({ ...analysis, browserSupport: e.target.value })}
                        className={INPUT_CLS}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
                  <h3 className="text-sm font-bold text-[#09192F] dark:text-white">
                    Future Enhancements
                  </h3>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={newEnhancement}
                      onChange={(e) => setNewEnhancement(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSimpleListItem('futureEnhancements', newEnhancement, () => setNewEnhancement(''));
                        }
                      }}
                      placeholder="Add future idea"
                      className={COMPACT_INPUT_CLS}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        addSimpleListItem('futureEnhancements', newEnhancement, () => setNewEnhancement(''))
                      }
                      className="rounded-xl bg-[#09192F] px-3.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]"
                    >
                      Add
                    </button>
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {analysis.futureEnhancements.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3 py-2 text-xs text-[#09192F] dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => removeSimpleListItem('futureEnhancements', idx)}
                          className="text-[#8C93A0] hover:text-red-600"
                          aria-label="Remove enhancement"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Confirmation Action Bar */}
          <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-[#EBEAE6] bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#111827]">
            <button
              type="button"
              onClick={() => setStep(0)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#EBEAE6] bg-white px-4 py-2.5 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Idea</span>
            </button>

            <button
              type="button"
              onClick={handleGenerateSRS}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#09192F] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
            >
              <span>Generate Complete SRS Document</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: BRIEF REDIRECT STATE */}
      {step === 3 && (
        <div className="mx-auto max-w-md rounded-2xl border border-[#EBEAE6] bg-white p-8 text-center dark:border-slate-800 dark:bg-[#111827]">
          <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-[#2B7A3E] dark:text-emerald-400" />
          <h2 className="text-lg font-bold text-[#09192F] dark:text-white">
            Building your SRS document...
          </h2>
        </div>
      )}
    </DashboardShell>
  );
}
