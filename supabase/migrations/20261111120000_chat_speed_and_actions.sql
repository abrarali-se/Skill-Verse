-- Faster sending, WhatsApp-style message actions, and a fix for reports.
-- Safe to run more than once.

-- 1. Replies and edits on messages.
alter table public.chat_messages add column if not exists reply_to_id uuid references public.chat_messages (id) on delete set null;
alter table public.chat_messages add column if not exists edited_at timestamptz;

-- Rate limit lookups for sending.
create index if not exists chat_messages_sender_recent_idx on public.chat_messages (sender_id, created_at desc);

-- 2. "Delete for me": hides messages for one person only.
create table if not exists public.chat_message_hides (
  user_id uuid not null references public.profiles (id) on delete cascade,
  message_id uuid not null references public.chat_messages (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, message_id)
);

alter table public.chat_message_hides enable row level security;

drop policy if exists "People read their own hidden messages" on public.chat_message_hides;
create policy "People read their own hidden messages"
  on public.chat_message_hides for select
  to authenticated
  using (user_id = auth.uid());

-- 3. Sending in one trip. The browser calls this directly, so a message doesn't wait on
--    the web server and several separate database checks. Every rule from the API still applies.
create or replace function public.send_chat_message(
  p_id uuid,
  p_conversation_id uuid,
  p_type text,
  p_content text default '',
  p_media_url text default null,
  p_reply_to_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_conversation record;
  v_other uuid;
  v_content text := coalesce(p_content, '');
  v_row public.chat_messages;
begin
  if v_user is null then
    raise exception 'Please sign in.' using errcode = '28000';
  end if;

  if exists (select 1 from public.profiles where id = v_user and is_banned) then
    raise exception 'This account is suspended.' using errcode = '42501';
  end if;

  if p_type not in ('text', 'code', 'image') then
    raise exception 'The message isn''t valid.' using errcode = '22023';
  end if;

  if p_type <> 'code' then
    v_content := btrim(v_content);
  end if;

  if char_length(v_content) > 2000 then
    raise exception 'Messages can be up to 2000 characters.' using errcode = '22023';
  end if;

  if p_type = 'image' then
    if p_media_url is null or p_media_url !~* '^https://([a-z0-9-]+\.ufs\.sh|utfs\.io)/' then
      raise exception 'The photo couldn''t be sent.' using errcode = '22023';
    end if;
  elsif btrim(v_content) = '' then
    raise exception 'The message is empty.' using errcode = '22023';
  end if;

  -- A retry of a message that already arrived returns it as it is.
  select * into v_row from public.chat_messages where id = p_id;
  if found then
    if v_row.sender_id is distinct from v_user then
      raise exception 'The message isn''t valid.' using errcode = '22023';
    end if;
    return to_jsonb(v_row);
  end if;

  select c.id, c.user_a_id, c.user_b_id, c.locked_at, s.status as swap_status
    into v_conversation
    from public.chat_conversations c
    left join public.swap_requests s on s.id = c.swap_request_id
   where c.id = p_conversation_id
     and v_user in (c.user_a_id, c.user_b_id);

  if not found then
    raise exception 'This conversation wasn''t found.' using errcode = 'P0002';
  end if;

  v_other := case when v_conversation.user_a_id = v_user then v_conversation.user_b_id else v_conversation.user_a_id end;

  if exists (select 1 from public.blocks where blocker_id = v_user and blocked_user_id = v_other) then
    raise exception 'You blocked this person. Neither of you can send messages.' using errcode = '42501';
  end if;
  if exists (select 1 from public.blocks where blocker_id = v_other and blocked_user_id = v_user) then
    raise exception 'You can''t reply to this conversation.' using errcode = '42501';
  end if;
  if v_conversation.locked_at is not null then
    raise exception 'An admin paused this chat.' using errcode = '42501';
  end if;
  if v_conversation.swap_status is distinct from 'accepted' then
    raise exception 'This swap has ended, so the chat is read only.' using errcode = '42501';
  end if;

  if (select count(*) from public.chat_messages where sender_id = v_user and created_at > now() - interval '1 minute') >= 40 then
    raise exception 'You''re sending messages too quickly. Please wait a moment.' using errcode = '54000';
  end if;

  if p_reply_to_id is not null and not exists (select 1 from public.chat_messages where id = p_reply_to_id and conversation_id = p_conversation_id) then
    p_reply_to_id := null;
  end if;

  insert into public.chat_messages (id, conversation_id, sender_id, message_type, content, media_url, reply_to_id, is_ai, is_flagged)
  values (p_id, p_conversation_id, v_user, p_type, v_content, case when p_type = 'image' then p_media_url end, p_reply_to_id, false, false)
  returning * into v_row;

  update public.chat_conversations set last_message_at = v_row.created_at where id = p_conversation_id;

  return to_jsonb(v_row);
end;
$$;

revoke all on function public.send_chat_message(uuid, uuid, text, text, text, uuid) from public, anon;
grant execute on function public.send_chat_message(uuid, uuid, text, text, text, uuid) to authenticated;

-- 4. Reports: no report could be saved. An older check on these columns rejected the values
--    the app sends, so the old checks are replaced with ones that match the app.
do $$
declare
  existing record;
begin
  for existing in
    select conname from pg_constraint
    where conrelid = 'public.reports'::regclass and contype = 'c'
      and (pg_get_constraintdef(oid) ilike '%reference_type%' or pg_get_constraintdef(oid) ilike '%content_type%')
  loop
    execute format('alter table public.reports drop constraint %I', existing.conname);
  end loop;
end $$;

alter table public.reports
  add constraint reports_reference_type_check check (reference_type is null or reference_type in ('user', 'conversation', 'listing', 'swap', 'session')),
  add constraint reports_content_type_check check (content_type is null or content_type in ('message', 'listing', 'profile', 'review'));

-- 5. Show anything else on reports that could still block a new report. Paste this output back.
select 'constraint' as kind, conname as name, pg_get_constraintdef(oid) as definition
  from pg_constraint where conrelid = 'public.reports'::regclass and contype in ('c', 'f')
union all
select 'trigger', tgname, pg_get_triggerdef(oid)
  from pg_trigger where tgrelid = 'public.reports'::regclass and not tgisinternal;
