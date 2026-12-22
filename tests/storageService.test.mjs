import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

test('workspace localStorage is isolated by Supabase user id and legacy data is copied only by explicit claim', async () => {
  const previousWindow = globalThis.window;
  globalThis.window = { localStorage: new MemoryStorage() };
  let server;
  try {
    server = await createServer({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom' });
    const storage = await server.ssrLoadModule('/src/services/storageService.ts');
    const projectA = { id: 'project-a', name: 'A private project' };
    const projectB = { id: 'project-b', name: 'B private project' };

    storage.saveProjects('supabase-user-a', [projectA]);
    storage.saveProjects('supabase-user-b', [projectB]);
    assert.deepEqual(storage.loadProjects('supabase-user-a'), [projectA]);
    assert.deepEqual(storage.loadProjects('supabase-user-b'), [projectB]);

    window.localStorage.setItem('speccraft_projects_v1', JSON.stringify([{ id: 'legacy-project', name: 'Unassigned' }]));
    window.localStorage.setItem('speccraft_documents_v1', JSON.stringify([{ id: 'legacy-doc', projectName: 'Unassigned' }]));
    assert.equal(storage.hasUnclaimedLegacyWorkspace(), true);
    const imported = storage.claimLegacyWorkspace('supabase-user-a');

    assert.equal(imported.projects.some((project) => project.id === 'legacy-project'), true);
    assert.equal(imported.documents.some((doc) => doc.id === 'legacy-doc'), true);
    assert.deepEqual(storage.loadProjects('supabase-user-b'), [projectB]);
    assert.equal(window.localStorage.getItem('speccraft_projects_v1') !== null, true);
    assert.throws(() => storage.claimLegacyWorkspace('supabase-user-b'), /already claimed by another account/);
  } finally {
    await server?.close();
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
