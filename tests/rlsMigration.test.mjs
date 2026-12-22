import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('SRS migrations default new ownership and keep owner-only RLS policies', async () => {
  const initial = await readFile(new URL('../supabase/migrations/20261222000100_secure_srs_documents.sql', import.meta.url), 'utf8');
  const ownership = await readFile(new URL('../supabase/migrations/20261222000200_default_srs_document_owner.sql', import.meta.url), 'utf8');

  assert.match(initial, /enable row level security/i);
  assert.match(initial, /for select to authenticated\s+using\s*\(\(select auth\.uid\(\)\) = user_id\)/i);
  assert.match(initial, /for insert to authenticated\s+with check\s*\(\(select auth\.uid\(\)\) = user_id\)/i);
  assert.match(initial, /for update to authenticated\s+using\s*\(\(select auth\.uid\(\)\) = user_id\)\s+with check\s*\(\(select auth\.uid\(\)\) = user_id\)/i);
  assert.match(initial, /for delete to authenticated\s+using\s*\(\(select auth\.uid\(\)\) = user_id\)/i);
  assert.match(ownership, /alter column user_id set default auth\.uid\(\)/i);
  assert.match(ownership, /check \(user_id is not null\) not valid/i);
});
