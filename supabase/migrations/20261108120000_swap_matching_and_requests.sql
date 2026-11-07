-- Skill swap flow: listing history and moderation, swap requests, live notifications and online status.

-- 1. Listings keep their history: removing one archives it, and admins can take one down.
alter table public.user_skills
  add column if not exists archived_at timestamptz,
  add column if not exists moderation_status text not null default 'active',
  add column if not exists moderation_reason text,
  add column if not exists moderated_by uuid references public.profiles (id) on delete set null,
  add column if not exists moderated_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'user_skills_moderation_status_check') then
    alter table public.user_skills
      add constraint user_skills_moderation_status_check check (moderation_status in ('active', 'removed'));
  end if;
end;
$$;

-- Only live listings take part in matching and the feed.
create index if not exists user_skills_live_idx
  on public.user_skills (skill_id, type)
  where archived_at is null and moderation_status = 'active' and visibility = 'public';

-- 2. Swap requests: clear statuses, a cancel reason, and one open swap per pair of people.
alter table public.swap_requests
  add column if not exists cancel_reason text,
  add column if not exists cancelled_by uuid references public.profiles (id) on delete set null,
  add column if not exists cancelled_at timestamptz;

do $$
declare
  existing record;
begin
  for existing in
    select conname from pg_constraint
    where conrelid = 'public.swap_requests'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.swap_requests drop constraint %I', existing.conname);
  end loop;

  alter table public.swap_requests
    add constraint swap_requests_status_check check (status in ('pending', 'accepted', 'rejected', 'ignored', 'cancelled'));

  if not exists (select 1 from pg_constraint where conname = 'swap_requests_not_self_check') then
    alter table public.swap_requests add constraint swap_requests_not_self_check check (sender_id <> receiver_id);
  end if;
end;
$$;

create unique index if not exists swap_requests_one_open_per_pair
  on public.swap_requests (least(sender_id, receiver_id), greatest(sender_id, receiver_id))
  where status in ('pending', 'accepted');

create index if not exists swap_requests_receiver_idx on public.swap_requests (receiver_id, status, created_at desc);
create index if not exists swap_requests_sender_idx on public.swap_requests (sender_id, status, created_at desc);

-- 3. Notifications: allow the swap events, let people read their own, and stream them live.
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
    'listing_removed', 'listing_restored', 'chat_message', 'session_reminder', 'system'
  ));

create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists "Users read their own notifications" on public.notifications;
create policy "Users read their own notifications"
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;

-- 4. Online status for matching.
create index if not exists profiles_last_seen_idx on public.profiles (last_seen_at desc);
