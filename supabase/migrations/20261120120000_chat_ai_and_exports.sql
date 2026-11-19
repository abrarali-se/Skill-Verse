-- Chat AI assistant, AI notes, AI usage tracking and admin AI settings.
-- Run once in the Supabase SQL editor. Safe to run again.

-- 1. AI answers shared with both people live in the chat itself.
--    is_ai already exists on chat_messages. ai_prompt keeps the question that was asked.
alter table public.chat_messages add column if not exists is_ai boolean not null default false;
alter table public.chat_messages add column if not exists ai_prompt text;

-- 2. Private questions and answers. Only the person who asked can see them.
create table if not exists public.chat_ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  question text not null check (char_length(question) between 1 and 1000),
  answer text not null default '',
  -- Set when the owner later shares this answer in the chat.
  shared_message_id uuid references public.chat_messages (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists chat_ai_messages_owner_idx on public.chat_ai_messages (conversation_id, owner_id, created_at desc);

-- 3. Notes the AI writes from the whole chat. "private" is for the owner, "shared" for both people.
create table if not exists public.chat_ai_notes (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  visibility text not null default 'private' check (visibility in ('private', 'shared')),
  content text not null,
  message_count int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists chat_ai_notes_conversation_idx on public.chat_ai_notes (conversation_id, created_at desc);

-- 4. One row per AI request, for limits and the admin usage page. No message text is stored here.
create table if not exists public.ai_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  conversation_id uuid references public.chat_conversations (id) on delete set null,
  kind text not null check (kind in ('ask', 'notes')),
  visibility text check (visibility in ('private', 'shared')),
  status text not null check (status in ('ok', 'error', 'limited', 'disabled')),
  model text,
  prompt_tokens int,
  completion_tokens int,
  latency_ms int,
  error text,
  created_at timestamptz not null default now()
);

create index if not exists ai_requests_user_idx on public.ai_requests (user_id, created_at desc);
create index if not exists ai_requests_created_idx on public.ai_requests (created_at desc);

-- 5. Admin switches and daily limits. Always exactly one row.
create table if not exists public.ai_settings (
  id boolean primary key default true check (id),
  assistant_enabled boolean not null default true,
  notes_enabled boolean not null default true,
  daily_asks int not null default 30 check (daily_asks between 1 and 500),
  daily_notes int not null default 5 check (daily_notes between 1 and 100),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

insert into public.ai_settings (id) values (true) on conflict (id) do nothing;

-- 6. Only the server (service role) reads or writes these tables.
alter table public.chat_ai_messages enable row level security;
alter table public.chat_ai_notes enable row level security;
alter table public.ai_requests enable row level security;
alter table public.ai_settings enable row level security;

revoke all on public.chat_ai_messages, public.chat_ai_notes, public.ai_requests, public.ai_settings from anon, authenticated;

-- 7. Check.
select table_name from information_schema.tables
where table_schema = 'public' and table_name in ('chat_ai_messages', 'chat_ai_notes', 'ai_requests', 'ai_settings');
