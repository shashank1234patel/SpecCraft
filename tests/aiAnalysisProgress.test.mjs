import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

const input = {
  projectName: 'Classroom Sensor Board',
  description: 'Monitor classroom temperature and show teachers when it needs attention.',
  targetUsers: ['Teachers'],
  additionalUsers: ['Lab Technicians'],
  techStackMode: 'specified',
  techStackPreference: 'Raspberry Pi and Python',
};

function mockResponse(result, status = 200) {
  return new Response(JSON.stringify(status === 200 ? { result } : { error: result }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('project analysis requests at most two sections concurrently and publishes each result as it arrives', async () => {
  const originalFetch = globalThis.fetch;
  let active = 0;
  let maximumActive = 0;
  const received = [];
  const completed = [];
  const events = [];
  let server;

  globalThis.fetch = async (url, init) => {
    const payload = JSON.parse(init.body);
    active += 1;
    maximumActive = Math.max(maximumActive, active);
    received.push(payload.section);
    await new Promise((resolve) => setTimeout(resolve, payload.section === 'requirements' ? 5 : 35));
    active -= 1;
    return mockResponse({
      ...(payload.section === 'overview' && {
        projectName: 'Classroom Sensor Board',
        overview: 'A sensor tool for classroom monitoring.',
        userRoles: [{ name: 'Lab Technicians', responsibilities: 'Maintain sensors.', permissions: 'Manage assigned devices.' }],
      }),
      ...(payload.section === 'requirements' && {
        functionalRequirements: [{ title: 'Read temperature', description: 'The system shall read the sensor.', priority: 'High', userRole: 'Teacher', expectedResult: 'A current reading appears.' }],
      }),
      ...(payload.section === 'architecture' && {
        systemArchitecture: 'Raspberry Pi running Python.',
        recommendations: [{ layer: 'Owner-selected stack', technology: 'Raspberry Pi and Python', purpose: 'Specified by owner.', whySelected: 'Preserved.', essential: 'Essential', simplerAlternative: 'None selected.' }],
      }),
    });
  };

  try {
    server = await createServer({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom' });
    const service = await server.ssrLoadModule('/src/services/aiService.ts');
    const outcome = await service.analyzeFullProjectIdea(input, 'live', {
      onStatus: (section, progress) => events.push({ kind: 'status', section, status: progress.status }),
      onResult: (analysis, section) => {
        completed.push({ overview: analysis.overview, requirements: analysis.functionalRequirements.length });
        events.push({ kind: 'result', section });
      },
    });

    assert.equal(maximumActive, 2);
    assert.deepEqual(received.sort(), ['architecture', 'overview', 'requirements']);
    assert.equal(completed.length, 3);
    assert.ok(completed[0].overview || completed[0].requirements > 0, 'the first section is published before all sections finish');
    assert.match(outcome.result.systemArchitecture, /Raspberry Pi and Python/);
    assert.equal(outcome.result.functionalRequirements.length, 1);
    assert.equal(outcome.sectionProgress.overview.status, 'completed');
    assert.equal(outcome.sectionProgress.requirements.status, 'completed');
    assert.equal(outcome.sectionProgress.architecture.status, 'completed');
    for (const section of ['overview', 'requirements', 'architecture']) {
      const resultIndex = events.findIndex((event) => event.kind === 'result' && event.section === section);
      const completeIndex = events.findIndex((event) => event.kind === 'status' && event.section === section && event.status === 'completed');
      assert.ok(resultIndex >= 0 && completeIndex > resultIndex, `${section} completes only after its result arrives`);
    }
  } finally {
    await server?.close();
    globalThis.fetch = originalFetch;
  }
});

test('a failed section stays failed while completed results are retained and the section can be retried', async () => {
  const originalFetch = globalThis.fetch;
  let failRequirements = true;
  let server;

  globalThis.fetch = async (url, init) => {
    const payload = JSON.parse(init.body);
    if (payload.section === 'requirements' && failRequirements) {
      return mockResponse('temporary model error', 502);
    }
    return mockResponse(payload.section === 'requirements'
      ? { functionalRequirements: [{ title: 'Retry succeeded', description: 'The system shall retry.', priority: 'Medium', userRole: 'Teacher', expectedResult: 'Requirement is shown.' }] }
      : { overview: 'Completed overview', systemArchitecture: 'Completed architecture.' });
  };

  try {
    server = await createServer({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom' });
    const service = await server.ssrLoadModule('/src/services/aiService.ts');
    const retryInput = { ...input, techStackMode: 'recommend' };
    const outcome = await service.analyzeFullProjectIdea(retryInput, 'live');
    assert.equal(outcome.sectionProgress.requirements.status, 'failed');
    assert.equal(outcome.result.overview, 'Completed overview');
    assert.equal(outcome.result.systemArchitecture, 'Completed architecture.');

    failRequirements = false;
    const section = await service.analyzeProjectSection(retryInput, 'requirements');
    const retried = service.mergeProjectAnalysis(outcome.result, section, retryInput);
    assert.equal(retried.overview, 'Completed overview');
    assert.equal(retried.functionalRequirements[0].title, 'Retry succeeded');
  } finally {
    await server?.close();
    globalThis.fetch = originalFetch;
  }
});
