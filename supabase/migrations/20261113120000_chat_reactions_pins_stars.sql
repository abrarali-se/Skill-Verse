-- Chat: reactions, pinned messages and starred (saved) messages.
-- The app writes these from the server only. Members can read what belongs to
-- their own conversations, which the live chat updates need.

-- 1. Pinned messages: up to three per conversation, visible to both people.
alter table public.chat_messages
  add column if not exists pinned_at timestamptz,
  add column if not exists pinned_by uuid references auth.users (id) on delete set null;

create index if not exists chat_messages_pinned_idx
  on public.chat_messages (conversation_id, pinned_at desc)
  where pinned_at is not null;

-- 2. Reactions: one emoji per person per message.
create table if not exists public.chat_message_reactions (
  message_id uuid not null references public.chat_messages (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);

alter table public.chat_message_reactions enable row level security;
revoke insert, update, delete, truncate on table public.chat_message_reactions from anon, authenticated;
grant select on table public.chat_message_reactions to authenticated;
grant all on table public.chat_message_reactions to service_role;

drop policy if exists "Members read reactions in their chats" on public.chat_message_reactions;
create policy "Members read reactions in their chats"
  on public.chat_message_reactions
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.chat_messages m
      join public.chat_conversations c on c.id = m.conversation_id
      where m.id = chat_message_reactions.message_id
        and (c.user_a_id = (select auth.uid()) or c.user_b_id = (select auth.uid()))
    )
  );

-- 3. Starred messages: private to the person who starred them.
create table if not exists public.chat_message_stars (
  user_id uuid not null references auth.users (id) on delete cascade,
  message_id uuid not null references public.chat_messages (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, message_id)
);

create index if not exists chat_message_stars_message_idx on public.chat_message_stars (message_id);

alter table public.chat_message_stars enable row level security;
revoke insert, update, delete, truncate on table public.chat_message_stars from anon, authenticated;
grant select on table public.chat_message_stars to authenticated;
grant all on table public.chat_message_stars to service_role;

drop policy if exists "People read their own stars" on public.chat_message_stars;
create policy "People read their own stars"
  on public.chat_message_stars
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- 4. Check: the two new tables and the new columns.
select table_name, column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and (
    table_name in ('chat_message_reactions', 'chat_message_stars')
    or (table_name = 'chat_messages' and column_name in ('pinned_at', 'pinned_by'))
  )
order by table_name, ordinal_position;
