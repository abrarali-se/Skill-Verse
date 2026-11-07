-- Swap rooms: a shared plan, scheduled sessions and reviews for every accepted swap.

-- 1. Goals: what each person will teach the other.
create table if not exists public.swap_goals (
  id uuid primary key default gen_random_uuid(),
  swap_request_id uuid not null references public.swap_requests (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  done_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists swap_goals_swap_idx on public.swap_goals (swap_request_id, created_at);

-- 2. Sessions: proposed by one person, confirmed by the other, completed after it happens.
create table if not exists public.swap_meetings (
  id uuid primary key default gen_random_uuid(),
  swap_request_id uuid not null references public.swap_requests (id) on delete cascade,
  proposed_by uuid not null references public.profiles (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  topic text not null check (char_length(topic) between 1 and 120),
  starts_at timestamptz not null,
  minutes integer not null check (minutes in (30, 45, 60, 90, 120)),
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'proposed' check (status in ('proposed', 'confirmed', 'declined', 'cancelled', 'completed')),
  responded_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists swap_meetings_swap_idx on public.swap_meetings (swap_request_id, starts_at);
create index if not exists swap_meetings_upcoming_idx on public.swap_meetings (starts_at) where status = 'confirmed';

-- 3. Reviews: one per person per swap, after at least one completed session.
create table if not exists public.swap_reviews (
  id uuid primary key default gen_random_uuid(),
  swap_request_id uuid not null references public.swap_requests (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete cascade,
  reviewee_id uuid not null references public.profiles (id) on delete cascade,
  stars integer not null check (stars between 1 and 5),
  body text check (body is null or char_length(body) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (swap_request_id, reviewer_id)
);

create index if not exists swap_reviews_reviewee_idx on public.swap_reviews (reviewee_id, created_at desc);

-- 4. Only the two people in a swap can read its room. Every write goes through the server.
alter table public.swap_goals enable row level security;
alter table public.swap_meetings enable row level security;
alter table public.swap_reviews enable row level security;

drop policy if exists "Swap members read goals" on public.swap_goals;
create policy "Swap members read goals" on public.swap_goals for select to authenticated
  using (exists (select 1 from public.swap_requests s where s.id = swap_request_id and (select auth.uid()) in (s.sender_id, s.receiver_id)));

drop policy if exists "Swap members read sessions" on public.swap_meetings;
create policy "Swap members read sessions" on public.swap_meetings for select to authenticated
  using (exists (select 1 from public.swap_requests s where s.id = swap_request_id and (select auth.uid()) in (s.sender_id, s.receiver_id)));

drop policy if exists "Swap members read reviews" on public.swap_reviews;
create policy "Swap members read reviews" on public.swap_reviews for select to authenticated
  using ((select auth.uid()) in (reviewer_id, reviewee_id));

-- 5. Live updates for the room panel.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'swap_goals') then
    alter publication supabase_realtime add table public.swap_goals;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'swap_meetings') then
    alter publication supabase_realtime add table public.swap_meetings;
  end if;
end;
$$;

-- 6. Notification types for sessions and reviews.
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
    'session_proposed', 'session_update', 'review_received'
  ));

-- 7. Chat: faster unread counts and the list of chats per person.
create index if not exists chat_messages_unread_sender_idx on public.chat_messages (conversation_id, sender_id) where read_at is null and deleted_at is null;
