import { GoogleGenAI } from '@google/genai';

const SECTION_SCHEMAS = {
  overview: {
    maxOutputTokens: 1200,
    fields: {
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
      userRoles: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            responsibilities: { type: 'string' },
            permissions: { type: 'string' },
          },
          required: ['name', 'responsibilities', 'permissions'],
        },
      },
      mainFeatures: { type: 'array', items: { type: 'string' } },
    },
    required: ['projectName', 'projectType', 'category', 'overview', 'purpose', 'objectives', 'scopeIncluded', 'scopeExcluded', 'targetAudience', 'userRoles', 'mainFeatures'],
    instruction: 'Return project identity, purpose, scope, audience, user roles, and main features only. Do not write functional requirements or technology architecture.',
  },
  requirements: {
    maxOutputTokens: 1700,
    fields: {
      functionalRequirements: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            description: { type: 'string' },
            priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
            userRole: { type: 'string' },
            expectedResult: { type: 'string' },
          },
          required: ['title', 'description', 'priority', 'userRole', 'expectedResult'],
        },
      },
      nonFunctionalRequirements: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            category: { type: 'string' },
            description: { type: 'string' },
            metric: { type: 'string' },
          },
          required: ['category', 'description', 'metric'],
        },
      },
    },
    required: ['functionalRequirements', 'nonFunctionalRequirements'],
    instruction: 'Return testable functional requirements and measurable non-functional requirements only. Avoid restating the project overview or architecture.',
  },
  architecture: {
    maxOutputTokens: 1700,
    fields: {
      recommendations: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            layer: { type: 'string' },
            technology: { type: 'string' },
            purpose: { type: 'string' },
            whySelected: { type: 'string' },
            essential: { type: 'string', enum: ['Essential', 'Optional'] },
            simplerAlternative: { type: 'string' },
          },
          required: ['layer', 'technology', 'purpose', 'whySelected', 'essential', 'simplerAlternative'],
        },
      },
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
    required: ['recommendations', 'frontendArchitecture', 'backendArchitecture', 'databaseNotes', 'apiIntegrationsNotes', 'authenticationRequirements', 'securityRequirements', 'systemArchitecture', 'hardwareRequirements', 'softwareRequirements', 'deploymentSummary', 'futureEnhancements', 'assumptions', 'conflictsDetected', 'followUpQuestions'],
    instruction: 'Return implementation architecture, technology fit, security, deployment, assumptions, conflicts, and follow-up questions only. Do not repeat overview or requirements.',
  },
};

const clampString = (value, maxLength) =>
  typeof value === 'string' ? value.trim().slice(0, maxLength) : '';

function parseJson(raw) {
  const text = String(raw || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  return JSON.parse(text);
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
  const section = body.section;
  const schema = SECTION_SCHEMAS[section];
  const input = body.input && typeof body.input === 'object' ? body.input : {};
  const projectName = clampString(input.projectName, 160);
  const description = clampString(input.description, 4000);
  const mainPurpose = clampString(input.mainPurpose, 1000);
  const additionalInfo = clampString(input.additionalInfo, 2000);
  const selectedUsers = [
    ...(Array.isArray(input.targetUsers) ? input.targetUsers.slice(0, 12).map((item) => clampString(item, 80)) : []),
    clampString(input.otherUser, 200),
    ...(Array.isArray(input.additionalUsers) ? input.additionalUsers.slice(0, 20).map((item) => clampString(item, 100)) : []),
  ].filter((user) => Boolean(user) && user !== 'Other');
  const stackMode = input.techStackMode === 'specified' ? 'specified' : 'recommend';
  const stackPreference = clampString(input.techStackPreference, 1000);

  if (!schema) return res.status(400).json({ error: 'Unknown analysis section.' });
  if (description.length < 10) return res.status(400).json({ error: 'Please describe your project in at least 10 characters.' });
  if (stackMode === 'specified' && !stackPreference) {
    return res.status(400).json({ error: 'The selected technology stack is empty.' });
  }

  const ai = getClient();
  if (!ai) return res.status(503).json({ error: 'Live Gemini AI is not configured on this Vercel project.' });

  const stackInstruction = stackMode === 'specified'
    ? `Use this owner-selected stack without substitutions: ${stackPreference}`
    : 'The owner requested recommendations. Recommend only the technologies needed for this project and label them as recommendations.';

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      generation_config: {
        max_output_tokens: schema.maxOutputTokens,
        thinking_level: 'low',
        temperature: 0.2,
      },
      system_instruction: [
        'You are a software requirements analyst. Be specific, concise, and avoid duplicate content.',
        'Preserve every user role supplied by the owner. Keep assumptions explicit and requirements testable.',
        stackInstruction,
        schema.instruction,
      ].join(' '),
      input: [
        `Project: ${projectName || 'Name not supplied'}`,
        `Description: ${description}`,
        mainPurpose ? `Purpose: ${mainPurpose}` : '',
        selectedUsers.length ? `User groups: ${[...new Set(selectedUsers)].join(', ')}` : '',
        additionalInfo ? `Constraints and extra context: ${additionalInfo}` : '',
      ].filter(Boolean).join('\n'),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: { type: 'object', properties: schema.fields, required: schema.required },
      },
    }, { timeout_ms: 50_000, retries: { strategy: 'none' } });

    if (interaction.status === 'incomplete' || !interaction.output_text?.trim()) {
      return res.status(502).json({ error: `Gemini returned an incomplete ${section} section.` });
    }
    return res.status(200).json({ result: parseJson(interaction.output_text), source: 'gemini-helium' });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Analysis section failed.';
    console.error(`AI ${section} section error:`, detail);
    return res.status(/timeout|timed out|deadline|abort/i.test(detail) ? 504 : 502).json({
      error: /timeout|timed out|deadline|abort/i.test(detail)
        ? `The ${section} section timed out. You can retry this section.`
        : `Gemini failed to generate the ${section} section: ${detail}`,
    });
  }
}
