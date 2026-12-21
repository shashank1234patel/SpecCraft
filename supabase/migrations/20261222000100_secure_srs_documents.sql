create table if not exists public.srs_documents (
  id text primary key,
  user_id uuid references auth.users (id) on delete cascade,
  document jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.srs_documents
  add column if not exists user_id uuid references auth.users (id) on delete cascade;

create index if not exists srs_documents_user_updated_idx
  on public.srs_documents (user_id, updated_at desc);

alter table public.srs_documents enable row level security;

-- Remove older permissive policies before replacing them with per-user rules.
do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'srs_documents'
  loop
    execute format('drop policy if exists %I on public.srs_documents', existing_policy.policyname);
  end loop;
end
$$;

revoke all on table public.srs_documents from anon;
grant select, insert, update, delete on table public.srs_documents to authenticated;

create policy srs_documents_select_own
  on public.srs_documents for select to authenticated
  using ((select auth.uid()) = user_id);

create policy srs_documents_insert_own
  on public.srs_documents for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy srs_documents_update_own
  on public.srs_documents for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy srs_documents_delete_own
  on public.srs_documents for delete to authenticated
  using ((select auth.uid()) = user_id);
