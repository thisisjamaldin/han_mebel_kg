create table public.drafts (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 caption text not null default '' check (char_length(caption) <= 2200),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.drafts enable row level security;
revoke all on public.drafts from anon;
grant select, insert, update, delete on public.drafts to authenticated;
create policy "Own drafts" on public.drafts for all to authenticated
 using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create index drafts_owner_idx on public.drafts(owner_id);
