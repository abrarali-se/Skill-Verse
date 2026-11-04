-- 1. Stop public access to registered email addresses.
--    The app reads this table only through the service role.
drop policy if exists "Public can read registered email addresses"
  on public.user_auth_management;

revoke all privileges
  on table public.user_auth_management
  from public, anon, authenticated;

-- 2. Bring account_status in line with accounts that are already suspended.
update public.user_auth_management m
set account_status = 'suspended', updated_at = now()
from public.profiles p
where p.id = m.user_id
  and p.is_banned = true
  and m.account_status = 'active';

-- 3. Failed sign-in tracking for the 5-attempt, 15-minute lockout.
create table if not exists public.auth_login_attempts (
  email text primary key,
  failed_count integer not null default 0,
  locked_until timestamptz,
  last_failed_at timestamptz not null default now()
);

alter table public.auth_login_attempts enable row level security;
revoke all privileges on table public.auth_login_attempts from public, anon, authenticated;
grant all privileges on table public.auth_login_attempts to service_role;

create or replace function public.record_login_failure(
  p_email text,
  p_max_attempts integer default 5,
  p_lock_minutes integer default 15
)
returns table (failed_count integer, locked_until timestamptz)
language plpgsql
set search_path = ''
as $$
#variable_conflict use_column
begin
  return query
  insert into public.auth_login_attempts as a (email, failed_count, last_failed_at)
  values (lower(p_email), 1, now())
  on conflict (email) do update set
    failed_count = case
      when a.locked_until is not null and a.locked_until <= now() then 1
      when a.last_failed_at < now() - make_interval(mins => p_lock_minutes) then 1
      else a.failed_count + 1
    end,
    locked_until = case
      when a.locked_until is not null and a.locked_until > now() then a.locked_until
      when a.locked_until is null
        and a.last_failed_at >= now() - make_interval(mins => p_lock_minutes)
        and a.failed_count + 1 >= p_max_attempts
        then now() + make_interval(mins => p_lock_minutes)
      else null
    end,
    last_failed_at = now()
  returning a.failed_count, a.locked_until;
end;
$$;

create or replace function public.clear_login_failures(p_email text)
returns void
language sql
set search_path = ''
as $$
  delete from public.auth_login_attempts where email = lower(p_email);
$$;

-- 4. Rate limits shared across serverless instances.
create table if not exists public.auth_rate_limits (
  key text primary key,
  request_count integer not null default 0,
  window_started_at timestamptz not null default now()
);

alter table public.auth_rate_limits enable row level security;
revoke all privileges on table public.auth_rate_limits from public, anon, authenticated;
grant all privileges on table public.auth_rate_limits to service_role;

create or replace function public.check_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  current_count integer;
begin
  -- Occasionally remove finished windows so the table stays small.
  if random() < 0.01 then
    delete from public.auth_rate_limits
    where window_started_at < now() - interval '1 day';
  end if;

  insert into public.auth_rate_limits as r (key, request_count, window_started_at)
  values (p_key, 1, now())
  on conflict (key) do update set
    request_count = case
      when r.window_started_at <= now() - make_interval(secs => p_window_seconds) then 1
      else r.request_count + 1
    end,
    window_started_at = case
      when r.window_started_at <= now() - make_interval(secs => p_window_seconds) then now()
      else r.window_started_at
    end
  returning r.request_count into current_count;

  return current_count <= p_limit;
end;
$$;

-- 5. Ends every session of a user. Supabase's admin API can't do this by user ID.
create or replace function public.admin_end_user_sessions(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.sessions where user_id = p_user_id;
$$;

revoke all on function public.record_login_failure(text, integer, integer) from public, anon, authenticated;
revoke all on function public.clear_login_failures(text) from public, anon, authenticated;
revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.admin_end_user_sessions(uuid) from public, anon, authenticated;
grant execute on function public.record_login_failure(text, integer, integer) to service_role;
grant execute on function public.clear_login_failures(text) to service_role;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;
grant execute on function public.admin_end_user_sessions(uuid) to service_role;

-- 6. Make the audit log permanent and private.
alter table public.admin_logs add column if not exists target_label text;
alter table public.admin_logs alter column action type text using action::text;
alter table public.admin_logs alter column target_type type text using target_type::text;

-- Rebuild foreign keys so deleting an account keeps its log rows, remove value
-- lists on action and target_type, and allow optional columns to stay empty, so
-- every admin action can be recorded.
do $$
declare
  item record;
begin
  for item in
    select a.attname
    from pg_attribute a
    where a.attrelid = 'public.admin_logs'::regclass
      and a.attnum > 0
      and not a.attisdropped
      and a.attnotnull
      and a.attname not in ('id', 'action', 'created_at')
  loop
    execute format('alter table public.admin_logs alter column %I drop not null', item.attname);
  end loop;

  for item in
    select c.conname, a.attname, c.confrelid::regclass as referenced
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
    where c.conrelid = 'public.admin_logs'::regclass
      and c.contype = 'f'
      and a.attname in ('admin_id', 'target_user_id')
  loop
    execute format('alter table public.admin_logs drop constraint %I', item.conname);
    execute format(
      'alter table public.admin_logs add constraint %I foreign key (%I) references %s (id) on delete set null',
      item.conname, item.attname, item.referenced
    );
  end loop;

  for item in
    select c.conname
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
    where c.conrelid = 'public.admin_logs'::regclass
      and c.contype = 'c'
      and a.attname in ('action', 'target_type')
  loop
    execute format('alter table public.admin_logs drop constraint if exists %I', item.conname);
  end loop;
end;
$$;

alter table public.admin_logs enable row level security;
revoke all privileges on table public.admin_logs from public, anon, authenticated;
grant all privileges on table public.admin_logs to service_role;

create index if not exists admin_logs_created_at_idx
  on public.admin_logs (created_at desc);
