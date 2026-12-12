-- HAREX AI foundation schema. Run ONLY in the NEW HAREX AI Supabase project.
-- Existing HAREX Store database must never run this migration.

create extension if not exists pgcrypto with schema extensions;

create type public.app_role as enum ('owner', 'member');
create type public.run_status as enum ('queued', 'running', 'completed', 'failed', 'cancelled');
create type public.task_status as enum ('queued', 'running', 'completed', 'failed', 'cancelled');
create type public.approval_status as enum ('pending', 'approved', 'rejected', 'expired');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  role public.app_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Public account metadata only. Provider tokens are intentionally stored separately.
create table public.connected_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
  provider_account_id text,
  account_label text,
  status text not null default 'pending' check (status in ('pending','connected','expired','revoked','error')),
  scopes text[] not null default '{}',
  connected_at timestamptz,
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, provider, provider_account_id)
);

-- Backend-only secrets. Never grant this table to anon/authenticated roles.
create table public.connected_account_secrets (
  account_id uuid primary key references public.connected_accounts(id) on delete cascade,
  encrypted_access_token text,
  encrypted_refresh_token text,
  encryption_key_version text not null default 'v1',
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);

create table public.agent_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  agent_key text not null,
  display_name text not null,
  description text,
  model text,
  is_enabled boolean not null default true,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, agent_key)
);

create table public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  agent_role_id uuid references public.agent_roles(id) on delete set null,
  status public.run_status not null default 'queued',
  objective text not null,
  input jsonb not null default '{}'::jsonb,
  output jsonb,
  error_message text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.agent_messages (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.agent_runs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  agent_key text not null,
  message_type text not null default 'message',
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.agent_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  run_id uuid references public.agent_runs(id) on delete set null,
  assigned_agent_id uuid references public.agent_roles(id) on delete set null,
  title text not null,
  description text,
  status public.task_status not null default 'queued',
  priority smallint not null default 3 check (priority between 1 and 5),
  due_at timestamptz,
  result jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  run_id uuid references public.agent_runs(id) on delete set null,
  action_type text not null,
  title text not null,
  description text,
  payload jsonb not null default '{}'::jsonb,
  payload_sha256 text,
  status public.approval_status not null default 'pending',
  decided_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  bucket_id text not null,
  object_path text not null,
  media_type text not null,
  mime_type text,
  file_size_bytes bigint,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(bucket_id, object_path)
);

create table public.social_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text,
  caption text,
  status text not null default 'draft' check (status in ('draft','in_review','approved','publishing','published','partially_published','failed')),
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.social_post_targets (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.social_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
  connected_account_id uuid references public.connected_accounts(id) on delete set null,
  provider_post_id text,
  status text not null default 'pending' check (status in ('pending','publishing','published','failed')),
  error_message text,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.oauth_states (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
  state_hash text not null unique,
  encrypted_pkce_verifier text,
  redirect_to text,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.user_memory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  memory_key text not null,
  memory_value jsonb not null,
  source text not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, memory_key)
);

create table public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  service text not null,
  operation text not null,
  units numeric(14,4) not null default 0,
  cost_usd numeric(14,6) not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  resource_type text,
  resource_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index agent_runs_user_created_idx on public.agent_runs(user_id, created_at desc);
create index agent_tasks_user_status_idx on public.agent_tasks(user_id, status, created_at desc);
create index approvals_user_status_idx on public.approvals(user_id, status, created_at desc);
create index connected_accounts_user_status_idx on public.connected_accounts(user_id, status);
create index social_posts_user_created_idx on public.social_posts(user_id, created_at desc);
create index agent_messages_run_created_idx on public.agent_messages(run_id, created_at);
create index audit_logs_user_created_idx on public.audit_logs(user_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger connected_accounts_updated_at before update on public.connected_accounts for each row execute function public.set_updated_at();
create trigger agent_roles_updated_at before update on public.agent_roles for each row execute function public.set_updated_at();
create trigger agent_tasks_updated_at before update on public.agent_tasks for each row execute function public.set_updated_at();
create trigger social_posts_updated_at before update on public.social_posts for each row execute function public.set_updated_at();
create trigger user_memory_updated_at before update on public.user_memory for each row execute function public.set_updated_at();

-- New signups are always members. Promote the intended owner manually in SQL Editor.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 'member')
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

-- Enable RLS everywhere. Owner can read workspace data; writes are server-side only in later milestones.
do $$ declare t text; begin
  foreach t in array array['profiles','connected_accounts','agent_roles','agent_runs','agent_messages','agent_tasks','approvals','media_assets','social_posts','social_post_targets','user_memory','usage_logs','audit_logs'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

create policy "profile_select_self" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "owner_read_connected_accounts" on public.connected_accounts for select to authenticated using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner' and p.id = user_id));
create policy "owner_read_agent_roles" on public.agent_roles for select to authenticated using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner' and p.id = user_id));
create policy "owner_read_agent_runs" on public.agent_runs for select to authenticated using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner' and p.id = user_id));
create policy "owner_read_agent_messages" on public.agent_messages for select to authenticated using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner' and p.id = user_id));
create policy "owner_read_agent_tasks" on public.agent_tasks for select to authenticated using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner' and p.id = user_id));
create policy "owner_read_approvals" on public.approvals for select to authenticated using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner' and p.id = user_id));
create policy "owner_read_media_assets" on public.media_assets for select to authenticated using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner' and p.id = user_id));
create policy "owner_read_social_posts" on public.social_posts for select to authenticated using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner' and p.id = user_id));
create policy "owner_read_social_post_targets" on public.social_post_targets for select to authenticated using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner' and p.id = user_id));
create policy "owner_read_user_memory" on public.user_memory for select to authenticated using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner' and p.id = user_id));
create policy "owner_read_usage_logs" on public.usage_logs for select to authenticated using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner' and p.id = user_id));
create policy "owner_read_audit_logs" on public.audit_logs for select to authenticated using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner' and p.id = user_id));

-- Revoke all client privileges from secret/token table and OAuth state table.
revoke all on public.connected_account_secrets from anon, authenticated;
revoke all on public.oauth_states from anon, authenticated;
revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated;
grant select on public.profiles, public.connected_accounts, public.agent_roles, public.agent_runs, public.agent_messages, public.agent_tasks, public.approvals, public.media_assets, public.social_posts, public.social_post_targets, public.user_memory, public.usage_logs, public.audit_logs to authenticated;

-- Storage buckets are private. Backend service role will manage object writes in a later milestone.
insert into storage.buckets (id, name, public, file_size_limit)
values
 ('user-files','user-files',false,52428800),
 ('generated-images','generated-images',false,52428800),
 ('generated-videos','generated-videos',false,524288000),
 ('generated-documents','generated-documents',false,52428800),
 ('brand-assets','brand-assets',false,104857600)
on conflict (id) do nothing;

-- No client storage policies yet: keep buckets private until signed-upload endpoints are implemented.
