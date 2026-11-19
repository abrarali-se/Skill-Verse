-- Chat AI, second step: @ai in the chat and the AI panel.
-- Run once in the Supabase SQL editor after 20261120120000_chat_ai_and_exports.sql. Safe to run again.

-- 1. Where a private question was asked: "inline" is @ai in the chat, "panel" is the AI panel.
alter table public.chat_ai_messages add column if not exists source text not null default 'inline';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'chat_ai_messages_source_check') then
    alter table public.chat_ai_messages add constraint chat_ai_messages_source_check check (source in ('inline', 'panel'));
  end if;
end $$;

-- 2. "refused" records questions the safety checks stopped before they reached the AI.
alter table public.ai_requests drop constraint if exists ai_requests_status_check;
alter table public.ai_requests add constraint ai_requests_status_check check (status in ('ok', 'error', 'limited', 'disabled', 'refused'));

-- 3. Check.
select column_name, data_type, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'chat_ai_messages' and column_name = 'source';
