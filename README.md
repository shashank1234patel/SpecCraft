<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/069da716-5b56-43b0-ad91-28b5858af964

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## SRS document storage

Set these Vite environment variables in `.env.local` for local development and in the Vercel project environment settings for deployments. Rebuild after changing them.

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Document cloud storage uses Supabase email/password authentication. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, enable email signups in Supabase Auth, and add the production site URL to the Auth redirect URL allowlist. Run [`supabase/migrations/20261222000100_secure_srs_documents.sql`](supabase/migrations/20261222000100_secure_srs_documents.sql) in the Supabase SQL Editor. The migration creates or updates `srs_documents` and restricts each row to its authenticated owner with RLS.

SRS documents are stored in Supabase and backed up in the current browser. Existing browser-local documents can be imported from the Documents page after signing in. Ownerless rows created before the migration are not exposed to users; import any remaining local copies after sign-in. If Supabase is unavailable, new documents remain available in that browser and the app reports the save failure.

Projects, settings, activity and the existing demo session remain browser-local. Documents saved in the browser can be imported from the Documents page. Import skips IDs already present in Supabase and leaves the original local copies in place. The workspace reset in Settings clears local projects, document backups and activity and leaves Supabase documents intact.

Run the document service tests with `node --test tests/srsDocumentService.test.mjs`. These tests use a mock HTTP response and do not contact Supabase.
