-- Swap posts with an exchange, a real chat with receipts, blocking, and reports.

-- 1. Swap posts: what you give, and what you want back.
--    An offer (type 'teach') lists skills wanted in return. A request (type 'learn') lists skills offered in return.
alter table public.user_skills
  add column if not exists exchange_skill_ids uuid[] not null default '{}',
  add column if not exists open_to_any boolean not null default false,
  add column if not exists languages text[] not null default '{english}',
  add column if not exists session_minutes integer not null default 60;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'user_skills_session_minutes_check') then
    alter table public.user_skills add constraint user_skills_session_minutes_check check (session_minutes in (30, 45, 60, 90, 120));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'user_skills_languages_check') then
    alter table public.user_skills add constraint user_skills_languages_check check (languages <@ array['english', 'urdu']::text[] and cardinality(languages) > 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'user_skills_exchange_size_check') then
    alter table public.user_skills add constraint user_skills_exchange_size_check check (cardinality(exchange_skill_ids) <= 8);
  end if;
end;
$$;

create index if not exists user_skills_exchange_idx on public.user_skills using gin (exchange_skill_ids);

-- 2. Conversations belong to a swap, and an admin can lock one.
alter table public.chat_conversations
  add column if not exists swap_request_id uuid references public.swap_requests (id) on delete set null,
  add column if not exists locked_at timestamptz,
  add column if not exists lock_reason text,
  add column if not exists locked_by uuid references public.profiles (id) on delete set null;

create index if not exists chat_conversations_user_a_idx on public.chat_conversations (user_a_id);
create index if not exists chat_conversations_user_b_idx on public.chat_conversations (user_b_id);

-- Links the chat opened before this migration to its accepted swap.
update public.chat_conversations c
set swap_request_id = s.id
from public.swap_requests s
where c.swap_request_id is null
  and s.status = 'accepted'
  and ((s.sender_id = c.user_a_id and s.receiver_id = c.user_b_id) or (s.sender_id = c.user_b_id and s.receiver_id = c.user_a_id));

-- 3. Messages: allowed types, and fast loading per chat.
do $$
declare
  existing record;
begin
  for existing in
    select conname from pg_constraint
    where conrelid = 'public.chat_messages'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%message_type%'
  loop
    execute format('alter table public.chat_messages drop constraint %I', existing.conname);
  end loop;
end;
$$;

alter table public.chat_messages
  add constraint chat_messages_type_check check (message_type in ('text', 'image', 'code', 'system'));

create index if not exists chat_messages_conversation_idx on public.chat_messages (conversation_id, created_at desc);
create index if not exists chat_messages_unread_idx on public.chat_messages (conversation_id, read_at) where read_at is null;

-- 4. Only the two people in a chat can read it. Every write goes through the server.
alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;

drop policy if exists "Participants read their conversations" on public.chat_conversations;
create policy "Participants read their conversations"
  on public.chat_conversations for select
  to authenticated
  using ((select auth.uid()) in (user_a_id, user_b_id));

drop policy if exists "Participants read their messages" on public.chat_messages;
create policy "Participants read their messages"
  on public.chat_messages for select
  to authenticated
  using (
    exists (
      select 1 from public.chat_conversations c
      where c.id = conversation_id and (select auth.uid()) in (c.user_a_id, c.user_b_id)
    )
  );

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_messages') then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_conversations') then
    alter publication supabase_realtime add table public.chat_conversations;
  end if;
end;
$$;

-- 5. Blocks: one row per pair and direction.
create unique index if not exists blocks_pair_key on public.blocks (blocker_id, blocked_user_id);

-- 6. Reports: clear statuses and reasons.
do $$
declare
  existing record;
begin
  for existing in
    select conname from pg_constraint
    where conrelid = 'public.reports'::regclass and contype = 'c'
      and (pg_get_constraintdef(oid) ilike '%status%' or pg_get_constraintdef(oid) ilike '%reason_category%')
  loop
    execute format('alter table public.reports drop constraint %I', existing.conname);
  end loop;
end;
$$;

alter table public.reports
  add constraint reports_status_check check (status in ('pending', 'reviewing', 'resolved', 'dismissed')),
  add constraint reports_reason_check check (reason_category in ('harassment', 'spam', 'no_show', 'inappropriate', 'fraud', 'other'));

create index if not exists reports_status_idx on public.reports (status, created_at desc);

-- 7. New notification types for chat and reports.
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
    'report_update', 'admin_warning', 'chat_locked'
  ));
