import type {
  AIMode,
  ChatMessage,
  IdeaAnalysisResult,
  ProjectData,
  ProjectReviewResult,
  RequirementImprovementResult,
} from '../types/srs';
import { validateProjectRequirements } from '../utils/validateRequirements';

export interface AIStatusResponse {
  configured: boolean;
  provider: string;
}

export async function checkServerAIStatus(): Promise<AIStatusResponse> {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) return { configured: false, provider: 'offline-template-only' };
    return (await res.json()) as AIStatusResponse;
  } catch {
    return { configured: false, provider: 'offline-template-only' };
  }
}

function buildContextString(project: ProjectData | null): string {
  if (!project) return '';
  return [
    `Project Name: ${project.name}`,
    `Type / Category: ${project.type} / ${project.category}`,
    `Description: ${project.description}`,
    `Purpose: ${project.objectives.purpose}`,
    `Roles: ${project.userRoles.map((r) => r.name).join(', ') || 'Not specified'}`,
    `Functional Requirements (${project.functionalRequirements.length}): ${project.functionalRequirements
      .slice(0, 12)
      .map((f) => `${f.id} ${f.title}`)
      .join('; ')}`,
    `Non-Functional Requirements (${project.nonFunctionalRequirements.length}): ${project.nonFunctionalRequirements
      .map((n) => `${n.category}: ${n.metric}`)
      .join('; ')}`,
  ].join('\n');
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof payload?.error === 'string' ? payload.error : `Request failed (${res.status})`);
  }
  return payload as T;
}

// ---------- Deterministic Offline Template Mode ----------

function offlineAnalyzeIdea(idea: string): IdeaAnalysisResult {
  const cleanIdea = idea.trim();
  const titleGuess =
    cleanIdea
      .replace(/^(create|build|design|develop|make)\s+(a|an|the)\s+/i, '')
      .replace(/[.!?]+$/, '')
      .slice(0, 48)
      .trim() || 'Software Application';
  const capitalized = titleGuess.charAt(0).toUpperCase() + titleGuess.slice(1);

  return {
    projectName: capitalized,
    summary: `[Offline Template Draft] A structured software system to address: "${cleanIdea}". Refine this summary with specific business workflows and deployment constraints.`,
    objectives: [
      `Digitize core operations described for ${capitalized}.`,
      'Centralize user records, permissions, and audit timestamps.',
      'Provide clear reporting and status visibility for stakeholders.',
    ],
    scopeIncluded: [
      'User authentication and role-based access control',
      'Core record creation, search, filtering, and editing',
      'Dashboard overview and exportable summary reports',
    ],
    scopeExcluded: [
      'Third-party legacy ERP migrations unless specified',
      'Native hardware firmware integrations',
    ],
    userRoles: [
      { name: 'Administrator', description: 'Manages users, system settings, and compliance reports.' },
      { name: 'Primary User', description: 'Performs core day-to-day workflows and reviews personal history.' },
      { name: 'Reviewer / Manager', description: 'Approves submitted items and tracks operational status.' },
    ],
    functionalRequirements: [
      {
        title: 'User Registration and Authentication',
        description: 'The system shall authenticate users securely and enforce role-based access permissions.',
        priority: 'High',
        userRole: 'All Users',
        expectedResult: 'Authorized users reach their permitted workspace; invalid attempts return a clear error.',
      },
      {
        title: 'Core Record Management (CRUD)',
        description: `The system shall allow authorized users to create, view, update, and archive primary records for ${capitalized}.`,
        priority: 'High',
        userRole: 'Primary User',
        expectedResult: 'Changes validate inputs before saving and persist with updated timestamps.',
      },
      {
        title: 'Search and Filtering',
        description: 'The system shall support keyword search and status/date filters across active records.',
        priority: 'Medium',
        userRole: 'Primary User',
        expectedResult: 'Matching records appear accurately with empty-state guidance when none match.',
      },
      {
        title: 'Exportable Summary Report',
        description: 'The system shall allow administrators to export filtered records and summaries as PDF or CSV.',
        priority: 'Medium',
        userRole: 'Administrator',
        expectedResult: 'Downloaded files match the active filter criteria.',
      },
    ],
    nonFunctionalRequirements: [
      { category: 'Security', description: 'Encrypt data in transit and enforce role checks on all mutations.', metric: 'TLS 1.2+ and zero unauthorized endpoint access.' },
      { category: 'Performance', description: 'Primary list and search views respond reliably under expected load.', metric: '95th percentile response time < 500 ms.' },
      { category: 'Reliability', description: 'Input validation prevents partial or corrupted record updates.', metric: 'Automated daily backups and clear error recovery.' },
    ],
    followUpQuestions: [
      'Who are the exact external stakeholders or paying customers?',
      'Which compliance or privacy regulations apply to your data?',
      'Do you need payment processing, SMS/email notifications, or external API sync?',
    ],
    assumptions: [
      'Offline Template Mode generated starter requirements using standard IEEE-830 patterns; no live AI model was queried.',
      'Replace placeholder role names and performance thresholds with verified stakeholder commitments.',
    ],
  };
}

function offlineImproveRequirement(
  title: string,
  description: string,
  userRole: string
): RequirementImprovementResult {
  const lower = description.toLowerCase();
  const flagged = ['fast', 'easy', 'simple', 'user-friendly', 'secure', 'reliable', 'scalable', 'etc', 'quick', 'seamless'].filter(
    (term) => new RegExp(`\\b${term}\\b`, 'i').test(lower)
  );
  const missing: string[] = [];
  if (!/\d+/.test(description)) missing.push('No measurable numeric target (e.g., response time, limit, or percentage).');
  if (!/shall|must/i.test(description)) missing.push('Missing testable normative phrasing ("The system shall...").');
  if (!/error|invalid|fail|reject|deny/i.test(description)) missing.push('Missing failure or invalid-input behavior.');

  const cleaned = description.trim().replace(/\.+$/, '');
  const rewritten = /^the system shall/i.test(cleaned)
    ? `${cleaned}, logging an audit timestamp and returning clear validation feedback when inputs are invalid.`
    : `The system shall allow ${userRole || 'an authorized user'} to ${cleaned.charAt(0).toLowerCase() + cleaned.slice(1)}, returning a clear confirmation or validation error message.`;

  return {
    improvedTitle: title.trim() || 'Refined Functional Requirement',
    improvedDescription: rewritten,
    suggestedPriority: /login|auth|pay|security|backup|encrypt|delete/i.test(lower) ? 'High' : 'Medium',
    expectedResult:
      'Action completes within the agreed SLA (< 2 seconds), persists the updated record, and surfaces an explicit error on invalid input.',
    ambiguitiesFound:
      flagged.length > 0
        ? flagged.map((t) => `"${t}" is subjective and should be replaced with a verifiable threshold.`)
        : ['No common subjective buzzwords detected by the offline rule scan.'],
    missingInformation: missing.length > 0 ? missing : ['Confirm edge-case behavior and stakeholder sign-off criteria.'],
    qualitySummary:
      'Offline Template Mode review: rewrote into testable "The system shall..." phrasing. Switch to Live Gemini AI for deep domain-specific critique.',
  };
}

function offlineReviewProject(project: ProjectData): ProjectReviewResult {
  const report = validateProjectRequirements(project);
  const conflicts: string[] = [];
  const highCount = project.functionalRequirements.filter((f) => f.priority === 'High').length;
  if (project.functionalRequirements.length > 0 && highCount === project.functionalRequirements.length) {
    conflicts.push('Every functional requirement is marked High priority; consider differentiating MVP vs. follow-up scope.');
  }
  return {
    completenessScore: report.score,
    summary: `Offline deterministic audit found ${report.issues.length} item(s) to review. Current completeness score is ${report.score}%.`,
    missingRequirements: report.missingAreas,
    potentialConflicts: conflicts,
    suggestions: report.issues.map((i) => i.suggestion),
    followUpQuestions: [
      'Have all High-priority requirements been confirmed with measurable expected results?',
      'What backup, recovery, and security compliance targets apply before release?',
    ],
  };
}

function offlineChatReply(message: string, project: ProjectData | null): string {
  const lower = message.toLowerCase();
  const projectLabel = project?.name ? `**${project.name}**` : 'your project';

  if (lower.includes('security')) {
    return `For ${projectLabel}, consider including these baseline security requirements (Offline Template Mode):\n- Role-based access control (RBAC) verified on every data mutation.\n- TLS 1.2+ encryption for all network requests.\n- Adaptive password hashing and session expiration after inactivity.\n- Validation and sanitization of all user-supplied inputs.\n- Audit logging for sensitive actions (deletions, role changes, exports).\n\nFollow-up: Does your project store regulated data (health, financial, or student records)?`;
  }
  if (lower.includes('what are functional')) {
    return `**Functional requirements** describe what the software must *do* — specific behaviors, workflows, inputs, and expected outputs.\n\nExamples:\n- "The system shall allow users to reset forgotten passwords using a time-limited email link."\n- "The system shall block course enrollment when seat capacity reaches zero."\n\nBy contrast, **non-functional requirements** define *how well* it performs (speed, security, uptime, accessibility).\n\nFollow-up: Which core workflow in ${projectLabel} would you like to turn into FR entries first?`;
  }
  if (lower.includes('missing') || lower.includes('review')) {
    if (project) {
      const report = validateProjectRequirements(project);
      const top = report.missingAreas.slice(0, 5);
      return `Quick deterministic check for ${projectLabel} (${report.score}% complete):\n${
        top.length > 0 ? top.map((m) => `- Missing/incomplete: ${m}`).join('\n') : '- Core sections look well populated!'
      }\n\nNote: Running in Offline Template Mode. Switch to Live Gemini AI for contextual analysis.`;
    }
  }
  return `Here is a structured starting checklist for ${projectLabel} (Offline Template Mode — no live model called):\n- **Authentication & Roles**: Sign-up, login, password reset, and role permissions.\n- **Core Workflows**: Create, read, update, archive, and search primary records.\n- **Error Handling**: Clear feedback on invalid forms or network errors.\n- **Non-Functional Targets**: Performance (< 500 ms p95), security (TLS + RBAC), and accessibility.\n- **Reporting / Export**: PDF or CSV downloads matching user filters.\n\nFollow-up: Paste a single unclear requirement or project idea in the analyzer tabs to generate structured JSON items.`;
}

// ---------- Public Modular AI API ----------

export async function analyzeProjectIdea(
  idea: string,
  mode: AIMode
): Promise<{ result: IdeaAnalysisResult; source: AIMode }> {
  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 350));
    return { result: offlineAnalyzeIdea(idea), source: 'demo' };
  }
  const response = await postJson<{ result: IdeaAnalysisResult }>('/api/ai/analyze-idea', { idea });
  return { result: response.result, source: 'live' };
}

export async function generateAdditionalRequirements(
  project: ProjectData,
  focus: string,
  mode: AIMode
): Promise<{
  functionalRequirements: IdeaAnalysisResult['functionalRequirements'];
  nonFunctionalRequirements: IdeaAnalysisResult['nonFunctionalRequirements'];
  followUpNotes: string[];
  source: AIMode;
}> {
  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 350));
    const sample = offlineAnalyzeIdea(`${project.name}: ${focus || project.description}`);
    return {
      functionalRequirements: sample.functionalRequirements.slice(0, 3),
      nonFunctionalRequirements: sample.nonFunctionalRequirements.slice(0, 2),
      followUpNotes: sample.assumptions,
      source: 'demo',
    };
  }
  const response = await postJson<{
    result: {
      functionalRequirements: IdeaAnalysisResult['functionalRequirements'];
      nonFunctionalRequirements: IdeaAnalysisResult['nonFunctionalRequirements'];
      followUpNotes: string[];
    };
  }>('/api/ai/generate-requirements', {
    projectName: project.name,
    description: project.description,
    focus,
    existingTitles: project.functionalRequirements.map((f) => f.title),
  });
  return { ...response.result, source: 'live' };
}

export async function improveRequirement(
  title: string,
  description: string,
  userRole: string,
  mode: AIMode
): Promise<{ result: RequirementImprovementResult; source: AIMode }> {
  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 300));
    return { result: offlineImproveRequirement(title, description, userRole), source: 'demo' };
  }
  const response = await postJson<{ result: RequirementImprovementResult }>('/api/ai/improve-requirement', {
    title,
    description,
    userRole,
  });
  return { result: response.result, source: 'live' };
}

export async function reviewProjectWithAI(
  project: ProjectData,
  mode: AIMode
): Promise<{ result: ProjectReviewResult; source: AIMode }> {
  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 300));
    return { result: offlineReviewProject(project), source: 'demo' };
  }
  const response = await postJson<{ result: ProjectReviewResult }>('/api/ai/review-project', { project });
  return { result: response.result, source: 'live' };
}

export async function regenerateSectionWithAI(
  sectionTitle: string,
  currentContent: string,
  instruction: string,
  project: ProjectData | null,
  mode: AIMode
): Promise<{ content: string; notes: string[]; source: AIMode }> {
  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 300));
    return {
      content: `${currentContent.trim()}\n\n[Offline Template Refinement — ${sectionTitle}]: Ensure all statements remain verifiable, avoid subjective adjectives, and link open questions to a named stakeholder before baseline approval.`,
      notes: ['Refined locally in Offline Template Mode. Switch to Live Gemini AI for full rewriting.'],
      source: 'demo',
    };
  }
  const response = await postJson<{ result: { content: string; notes: string[] } }>(
    '/api/ai/regenerate-section',
    {
      sectionTitle,
      currentContent,
      instruction,
      projectContext: buildContextString(project),
    }
  );
  return { ...response.result, source: 'live' };
}

export async function sendAIChatMessage(
  message: string,
  history: ChatMessage[],
  project: ProjectData | null,
  mode: AIMode
): Promise<{ reply: string; source: AIMode }> {
  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 300));
    return { reply: offlineChatReply(message, project), source: 'demo' };
  }
  const response = await postJson<{ reply: string }>('/api/ai/chat', {
    message,
    projectContext: buildContextString(project),
    history: history.map((h) => ({ role: h.role, content: h.content })),
  });
  return { reply: response.reply, source: 'live' };
}
