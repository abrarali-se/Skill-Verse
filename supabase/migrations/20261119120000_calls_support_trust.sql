-- Calls ring the partner, members can ask Skill-Verse for help, and admins can adjust Trust Scores.

-- 1. Two new notification types: a call started, and an answer to a help request.
do $$
declare
  existing record;
begin
  for existing in
    select conname from pg_constraint
    where conrelid = 'public.notifications'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%type%'
  loop
    execute format('alter table public.notifications drop constraint %I', existing.conname);
  end loop;
end;
$$;

alter table public.notifications
  add constraint notifications_type_check check (type in (
    'swap_request', 'swap_accepted', 'swap_rejected', 'swap_cancelled', 'new_match',
    'listing_removed', 'listing_restored', 'chat_message', 'session_reminder', 'system',
    'report_update', 'admin_warning', 'chat_locked',
    'session_proposed', 'session_update', 'review_received',
    'call_started', 'support_update'
  ));

-- 2. Help requests: members write in, admins answer and close them.
create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('support', 'account', 'safety', 'data_removal', 'feedback')),
  subject text not null check (char_length(subject) between 3 and 120),
  message text not null check (char_length(message) between 10 and 2000),
  status text not null default 'open' check (status in ('open', 'in_progress', 'closed')),
  admin_reply text check (admin_reply is null or char_length(admin_reply) <= 2000),
  replied_by uuid references public.profiles (id) on delete set null,
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists support_requests_user_idx on public.support_requests (user_id, created_at desc);
create index if not exists support_requests_open_idx on public.support_requests (created_at desc) where status <> 'closed';

-- Only the server (service role) reads and writes these; the API routes check who is asking.
alter table public.support_requests enable row level security;
revoke all privileges on table public.support_requests from public, anon, authenticated;
grant all privileges on table public.support_requests to service_role;

-- 3. An admin's manual Trust Score adjustment, added on top of the calculated score.
alter table public.profiles add column if not exists trust_adjustment integer not null default 0;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_trust_adjustment_range') then
    alter table public.profiles add constraint profiles_trust_adjustment_range check (trust_adjustment between -50 and 50);
  end if;
end;
$$;

-- 4. Trust Score history accepts admin changes ("admin" as the source), with the admin's reason.
create table if not exists public.trust_score_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  old_score integer,
  new_score integer,
  source text,
  reason text,
  created_at timestamptz not null default now()
);

alter table public.trust_score_history alter column source type text using source::text;

do $$
declare
  existing record;
begin
  for existing in
    select conname from pg_constraint
    where conrelid = 'public.trust_score_history'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%source%'
  loop
    execute format('alter table public.trust_score_history drop constraint %I', existing.conname);
  end loop;
end;
$$;

create index if not exists trust_score_history_user_idx on public.trust_score_history (user_id, created_at desc);
