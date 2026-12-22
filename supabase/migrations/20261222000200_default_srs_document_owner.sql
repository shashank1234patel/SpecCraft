-- New browser inserts receive the current authenticated owner even if a caller
-- accidentally omits user_id. Existing ownerless rows are intentionally left
-- unchanged: assigning them to the current user could expose another person's
-- data. The existing RLS policies keep NULL-owned rows inaccessible.
alter table public.srs_documents
  alter column user_id set default auth.uid();

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.srs_documents'::regclass
      and conname = 'srs_documents_user_id_required'
  ) then
    -- NOT VALID preserves pre-existing ownerless rows while enforcing ownership
    -- for every new insert and every updated row.
    alter table public.srs_documents
      add constraint srs_documents_user_id_required check (user_id is not null) not valid;
  end if;
end
$$;

alter table public.srs_documents enable row level security;
