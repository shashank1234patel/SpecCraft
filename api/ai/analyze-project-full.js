import { GoogleGenAI } from '@google/genai';

const MAX_DESCRIPTION_LENGTH = 4000;

function clampString(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function parseJson(raw) {
  const cleaned = String(raw || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  return JSON.parse(cleaned);
}

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.length < 10) return null;
  return new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'speccraft-vercel' } } });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const projectName = clampString(body.projectName, 160);
  const description = clampString(body.description, MAX_DESCRIPTION_LENGTH);
  const mainPurpose = clampString(body.mainPurpose, 1000);
  const additionalInfo = clampString(body.additionalInfo, 2000);
  const otherUser = clampString(body.otherUser, 200);
  const targetUsers = Array.isArray(body.targetUsers)
    ? body.targetUsers.slice(0, 12).map((user) => clampString(user, 80)).filter(Boolean)
    : [];
  const additionalUsers = Array.isArray(body.additionalUsers)
    ? body.additionalUsers.slice(0, 20).map((user) => clampString(user, 100)).filter(Boolean)
    : [];
  const techStackMode = body.techStackMode === 'specified' ? 'specified' : 'recommend';
  const techStackPreference = clampString(body.techStackPreference, 1000);

  if (description.length < 10) {
    return res.status(400).json({ error: 'Please describe your project idea in at least 10 characters.' });
  }
  if (techStackMode === 'specified' && !techStackPreference) {
    return res.status(400).json({ error: 'Please enter the technology stack you want to use.' });
  }

  const ai = getClient();
  if (!ai) {
    return res.status(503).json({ error: 'Live Gemini AI is not configured. Add GEMINI_API_KEY to this Vercel project environment.' });
  }

  const users = [...targetUsers.filter((user) => user !== 'Other'), otherUser, ...additionalUsers]
    .filter(Boolean)
    .join(', ');
  const stackInstruction = techStackMode === 'specified'
    ? `The owner selected this stack. Preserve it exactly and do not substitute technologies: ${techStackPreference}`
    : 'The owner explicitly asked for technology recommendations. Clearly mark every suggested technology as a recommendation and explain the trade-offs.';

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      generation_config: {
        max_output_tokens: 4096,
        thinking_level: 'low',
        temperature: 0.2,
      },
      system_instruction: [
        'You are SpecCraft AI, a careful software requirements engineer. Produce a complete, practical SRS foundation as JSON.',
        'Keep user roles supplied by the owner. Add project-specific roles only when clearly implied, and never omit any supplied role.',
        stackInstruction,
        'When a chosen stack appears incompatible with a requirement, describe the conflict and ask a follow-up question. Do not silently replace the stack.',
        'Make functional requirements testable using “The system shall”. Label assumptions and keep metrics realistic.',
      ].join(' '),
      input: [
        `Project name: ${projectName || 'Infer from the description'}`,
        `Description: ${description}`,
        `Main purpose: ${mainPurpose || 'Not separately specified'}`,
        `Additional information: ${additionalInfo || 'None'}`,
        `Users and roles selected by the owner: ${users || 'Infer from the description'}`,
        `Technology choice: ${stackInstruction}`,
        'Return JSON with projectName, projectType, category, overview, purpose, problemsSolved, expectedOutcomes, objectives, scopeIncluded, scopeExcluded, targetAudience, userRoles, mainFeatures, functionalRequirements, nonFunctionalRequirements, recommendations, frontendArchitecture, backendArchitecture, databaseNotes, apiIntegrationsNotes, authenticationRequirements, securityRequirements, systemArchitecture, hardwareRequirements, softwareRequirements, networkRequirements, browserSupport, operatingSystems, deploymentSummary, futureEnhancements, assumptions, conflictsDetected, and followUpQuestions.',
      ].join('\n\n'),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            projectName: { type: 'string' },
            projectType: { type: 'string' },
            category: { type: 'string' },
            overview: { type: 'string' },
            purpose: { type: 'string' },
            problemsSolved: { type: 'string' },
            expectedOutcomes: { type: 'string' },
            objectives: { type: 'array', items: { type: 'string' } },
            scopeIncluded: { type: 'array', items: { type: 'string' } },
            scopeExcluded: { type: 'array', items: { type: 'string' } },
            targetAudience: { type: 'string' },
            userRoles: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, responsibilities: { type: 'string' }, permissions: { type: 'string' } }, required: ['name', 'responsibilities', 'permissions'] } },
            mainFeatures: { type: 'array', items: { type: 'string' } },
            functionalRequirements: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, description: { type: 'string' }, priority: { type: 'string', enum: ['High', 'Medium', 'Low'] }, userRole: { type: 'string' }, expectedResult: { type: 'string' } }, required: ['title', 'description', 'priority', 'userRole', 'expectedResult'] } },
            nonFunctionalRequirements: { type: 'array', items: { type: 'object', properties: { category: { type: 'string' }, description: { type: 'string' }, metric: { type: 'string' } }, required: ['category', 'description', 'metric'] } },
            recommendations: { type: 'array', items: { type: 'object', properties: { layer: { type: 'string' }, technology: { type: 'string' }, purpose: { type: 'string' }, whySelected: { type: 'string' }, essential: { type: 'string', enum: ['Essential', 'Optional'] }, simplerAlternative: { type: 'string' } }, required: ['layer', 'technology', 'purpose', 'whySelected', 'essential', 'simplerAlternative'] } },
            frontendArchitecture: { type: 'string' },
            backendArchitecture: { type: 'string' },
            databaseNotes: { type: 'string' },
            apiIntegrationsNotes: { type: 'string' },
            authenticationRequirements: { type: 'string' },
            securityRequirements: { type: 'array', items: { type: 'string' } },
            systemArchitecture: { type: 'string' },
            hardwareRequirements: { type: 'string' },
            softwareRequirements: { type: 'string' },
            networkRequirements: { type: 'string' },
            browserSupport: { type: 'string' },
            operatingSystems: { type: 'string' },
            deploymentSummary: { type: 'string' },
            futureEnhancements: { type: 'array', items: { type: 'string' } },
            assumptions: { type: 'array', items: { type: 'string' } },
            conflictsDetected: { type: 'array', items: { type: 'string' } },
            followUpQuestions: { type: 'array', items: { type: 'string' } },
          },
          required: ['projectName', 'projectType', 'category', 'overview', 'purpose', 'objectives', 'scopeIncluded', 'scopeExcluded', 'targetAudience', 'userRoles', 'mainFeatures', 'functionalRequirements', 'nonFunctionalRequirements', 'recommendations', 'systemArchitecture', 'hardwareRequirements', 'softwareRequirements', 'deploymentSummary', 'futureEnhancements', 'assumptions', 'conflictsDetected', 'followUpQuestions'],
        },
      },
    }, { timeout_ms: 55_000, retries: { strategy: 'none' } });

    if (interaction.status === 'incomplete' || !interaction.output_text?.trim()) {
      return res.status(502).json({ error: 'Gemini returned an incomplete project analysis. Please try again.' });
    }
    const result = parseJson(interaction.output_text);
    return res.status(200).json({ result, source: 'gemini-helium' });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Project analysis failed.';
    console.error('AI full project analysis error:', detail);
    if (/timeout|timed out|deadline|abort/i.test(detail)) {
      return res.status(504).json({ error: 'AI analysis timed out. Please try again.' });
    }
    return res.status(502).json({ error: `Gemini AI request failed: ${detail}` });
  }
}
