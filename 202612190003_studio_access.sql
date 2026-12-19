alter table public.studio_connections drop constraint studio_connections_owner_id_fkey;
alter table public.studio_oauth_states drop constraint studio_oauth_states_owner_id_fkey;
alter table public.studio_messages drop constraint studio_messages_owner_id_fkey;
alter table public.studio_uploads drop constraint studio_uploads_owner_id_fkey;
create table public.studio_access (
 owner_id uuid primary key,
 key_hash text not null unique,
 created_at timestamptz not null default now()
);
create table public.studio_drafts (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.studio_access(owner_id),
 caption text not null check (char_length(caption) between 1 and 2200),
 created_at timestamptz not null default now()
);
alter table public.studio_access enable row level security;
alter table public.studio_drafts enable row level security;
revoke all on public.studio_access,public.studio_drafts from anon,authenticated;
grant all on public.studio_access,public.studio_drafts to service_role;
drop policy "Read own messages" on public.studio_messages;
revoke all on public.studio_messages from authenticated;
drop policy "Upload own studio media" on storage.objects;
drop policy "Read own studio media" on storage.objects;
drop policy "Delete own studio media" on storage.objects;
