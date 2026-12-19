create table public.studio_connections (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 sealed text not null,
 ig_id text unique,
 verify_hash text unique not null,
 auto_reply boolean not null default false,
 updated_at timestamptz not null default now()
);
create table public.studio_oauth_states (
 state_hash text primary key,
 owner_id uuid not null references auth.users(id) on delete cascade,
 expires_at timestamptz not null
);
create table public.studio_messages (
 id text primary key,
 owner_id uuid not null references auth.users(id) on delete cascade,
 peer_id text not null,
 direction text not null check (direction in ('in','out')),
 body text not null,
 sent_at timestamptz not null default now()
);
create index studio_messages_owner_time on public.studio_messages(owner_id,sent_at desc);
alter table public.studio_connections enable row level security;
alter table public.studio_oauth_states enable row level security;
alter table public.studio_messages enable row level security;
revoke all on public.studio_connections, public.studio_oauth_states, public.studio_messages from anon, authenticated;
grant all on public.studio_connections, public.studio_oauth_states, public.studio_messages to service_role;
grant select on public.studio_messages to authenticated;
create policy "Read own messages" on public.studio_messages for select to authenticated using ((select auth.uid())=owner_id);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('studio-media','studio-media',false,20971520,array['image/jpeg','video/mp4','video/quicktime'])
 on conflict (id) do nothing;
create policy "Upload own studio media" on storage.objects for insert to authenticated
 with check (bucket_id='studio-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Read own studio media" on storage.objects for select to authenticated
 using (bucket_id='studio-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Delete own studio media" on storage.objects for delete to authenticated
 using (bucket_id='studio-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
create table public.studio_uploads (
 container_id text primary key,
 owner_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 published_id text
);
alter table public.studio_uploads enable row level security;
revoke all on public.studio_uploads from anon, authenticated;
grant all on public.studio_uploads to service_role;
