import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('SRS document operations use the configured table', async () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env.VITE_SUPABASE_URL;
  const originalKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  process.env.VITE_SUPABASE_URL = 'https://example.supabase.co';
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'test-publishable-key';
  const rows = new Map();
  let failNext = false;

  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    assert.equal(url.origin, 'https://example.supabase.co');
    assert.equal(url.pathname, '/rest/v1/srs_documents');
    const id = url.searchParams.get('id')?.replace(/^eq\./, '');
    const userId = url.searchParams.get('user_id')?.replace(/^eq\./, '');
    const respond = (body, headers = {}, status = 200) => new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json', ...headers },
    });
    if (failNext) {
      failNext = false;
      return respond({ message: 'Example database error' }, {}, 500);
    }
    if (request.method === 'POST') {
      const row = await request.json();
      assert.ok(row.user_id, 'insert includes an owner');
      rows.set(row.id, row);
      return respond(row);
    }
    if (request.method === 'PATCH') {
      const ownerId = url.searchParams.get('user_id')?.replace(/^eq\./, '');
      const existing = rows.get(id);
      if (!existing || existing.user_id !== ownerId) return respond({ message: 'row not found' }, {}, 406);
      const row = { ...existing, ...await request.json() };
      rows.set(id, row);
      return respond(row);
    }
    if (request.method === 'DELETE') {
      const ownerId = url.searchParams.get('user_id')?.replace(/^eq\./, '');
      const existing = rows.get(id);
      if (!existing || existing.user_id !== ownerId) return respond({ message: 'row not found' }, {}, 406);
      rows.delete(id);
      return respond({ id });
    }
    if (request.method === 'GET') {
      const selected = [...rows.values()].filter((row) => row.user_id === userId && (!id || row.id === id));
      const offset = Number(url.searchParams.get('offset') || 0);
      const limit = Math.min(2, Number(url.searchParams.get('limit') || 2));
      const page = selected.slice(offset, offset + limit);
      return respond(page.map((row) => ({ document: row.document })), {
        'Content-Range': `${offset}-${offset + Math.max(0, page.length - 1)}/${selected.length}`,
      });
    }
    throw new Error(`Unexpected method ${request.method}`);
  };

  let server;
  try {
    server = await createServer({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom' });
    const service = await server.ssrLoadModule('/src/services/srsDocumentService.ts');
    const document = {
      id: 'doc_test', projectId: 'proj_test', projectName: 'Example', title: 'Example SRS',
      version: '1.0', author: 'Example', status: 'Draft', sections: [], warnings: [],
      completenessScore: 0, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
    };
    const userA = 'user_a';
    const userB = 'user_b';
    const documentA = { ...document, id: 'doc_user_a' };
    const documentB = { ...document, id: 'doc_user_b', projectName: 'Private B' };
    assert.deepEqual(await service.createSrsDocument(documentA, userA), documentA);
    assert.deepEqual(await service.createSrsDocument(documentB, userB), documentB);
    assert.deepEqual(await service.fetchSrsDocuments(userA), [documentA]);
    assert.deepEqual(await service.fetchSrsDocuments(userB), [documentB]);
    assert.deepEqual(await service.fetchSrsDocument(documentA.id, userA), documentA);
    assert.equal(await service.fetchSrsDocument(documentA.id, userB), null);
    const updated = { ...documentA, status: 'Completed' };
    assert.deepEqual(await service.updateSrsDocument(updated, userA), updated);
    assert.deepEqual(await service.fetchSrsDocument(documentA.id, userA), updated);
    assert.deepEqual(await service.fetchSrsDocument(documentB.id, userB), documentB);
    await assert.rejects(service.updateSrsDocument({ ...documentA, status: 'Draft' }, userB), /row not found/);
    await assert.rejects(service.deleteSrsDocument(documentA.id, userB), /row not found/);
    await service.deleteSrsDocument(documentA.id, userA);
    assert.equal(await service.fetchSrsDocument(documentA.id, userA), null);
    assert.deepEqual(await service.fetchSrsDocuments(userB), [documentB]);
    for (const id of ['doc_1', 'doc_2', 'doc_3']) await service.createSrsDocument({ ...document, id }, userA);
    assert.equal((await service.fetchSrsDocuments(userA)).length, 3);
    failNext = true;
    await assert.rejects(service.fetchSrsDocuments(userA), /Example database error/);
    await assert.rejects(service.fetchSrsDocuments(''), /authenticated user is required/);
  } finally {
    await server?.close();
    globalThis.fetch = originalFetch;
    if (originalUrl === undefined) delete process.env.VITE_SUPABASE_URL;
    else process.env.VITE_SUPABASE_URL = originalUrl;
    if (originalKey === undefined) delete process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    else process.env.VITE_SUPABASE_PUBLISHABLE_KEY = originalKey;
  }
});
