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

Authentication and cloud document access use Supabase Auth. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Enable email signups and the Google provider in Supabase Auth. For Google, add the OAuth client ID and secret from Google Cloud, and register the Supabase callback URL shown in provider settings with Google. Add the production site URL to Supabase's Auth redirect URL allowlist. Apply both migrations in timestamp order: [`20261222000100_secure_srs_documents.sql`](supabase/migrations/20261222000100_secure_srs_documents.sql) enables owner-only RLS and [`20261222000200_default_srs_document_owner.sql`](supabase/migrations/20261222000200_default_srs_document_owner.sql) defaults new row ownership to `auth.uid()`.

Every database document row is scoped to its `user_id`, and RLS checks that it matches `auth.uid()` for reads and writes. Existing rows with no owner are kept unchanged and remain inaccessible until an administrator safely identifies their rightful owners. Do not assign those rows to whichever user signs in first.

Projects, activity, settings, active-project selection, and document backups are stored in browser-local keys namespaced by the authenticated Supabase user ID. The app does not load the old shared browser keys during sign-in. In Settings, an account holder can explicitly claim ownerless legacy browser data; the original keys remain as a recovery copy, and only one account can claim those legacy keys in that browser. Browser document backups can then be imported from Documents; successful imports leave the browser copies in place. Workspace reset clears only the current account's browser namespace and leaves Supabase documents intact.

Run the isolation tests with `node --test tests/srsDocumentService.test.mjs tests/storageService.test.mjs tests/rlsMigration.test.mjs`. They use mock HTTP responses, browser storage, and migration checks; they do not contact Supabase.
