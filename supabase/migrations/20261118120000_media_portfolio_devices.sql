-- 1. Chat photos and profile banners live in Supabase Storage.
--    The server hands out one-time upload links, so the browser can't write anywhere else.
--    Files are public by link, like before, with long random names.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('chat-media', 'chat-media', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  ('profile-media', 'profile-media', true, 4194304, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 2. Sending a photo: accept photos stored in this chat's own folder (and older UploadThing ones).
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
    if p_media_url is null or not (
      p_media_url ~* ('^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/chat-media/' || p_conversation_id::text || '/')
      or p_media_url ~* '^https://([a-z0-9-]+\.ufs\.sh|utfs\.io)/'
    ) then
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

-- 3. Portfolio on the profile: a banner, links, projects, and an optional public page.
alter table public.profiles
  add column if not exists banner_url text,
  add column if not exists links jsonb not null default '[]'::jsonb,
  add column if not exists portfolio jsonb not null default '[]'::jsonb,
  add column if not exists portfolio_public boolean not null default false;

alter table public.profiles drop constraint if exists profiles_links_is_list;
alter table public.profiles add constraint profiles_links_is_list check (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 8);
alter table public.profiles drop constraint if exists profiles_portfolio_is_list;
alter table public.profiles add constraint profiles_portfolio_is_list check (jsonb_typeof(portfolio) = 'array' and jsonb_array_length(portfolio) <= 12);

-- 4. Your signed-in devices, so you can see them before signing any out.
--    These read and remove only your own sessions.
create or replace function public.list_my_sessions()
returns table (id uuid, created_at timestamptz, updated_at timestamptz, user_agent text, ip text)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.created_at, s.updated_at, s.user_agent, host(s.ip)
  from auth.sessions s
  where s.user_id = auth.uid()
    and (s.not_after is null or s.not_after > now())
  order by s.updated_at desc nulls last;
$$;

create or replace function public.revoke_my_session(p_session_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from auth.sessions where id = p_session_id and user_id = auth.uid();
  return found;
end;
$$;

revoke all on function public.list_my_sessions() from public, anon;
revoke all on function public.revoke_my_session(uuid) from public, anon;
grant execute on function public.list_my_sessions() to authenticated;
grant execute on function public.revoke_my_session(uuid) to authenticated;

-- 5. Check.
select
  (select count(*) from storage.buckets where id in ('chat-media', 'profile-media')) as buckets,
  (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name in ('banner_url', 'links', 'portfolio', 'portfolio_public')) as profile_columns,
  (select count(*) from pg_proc where proname in ('list_my_sessions', 'revoke_my_session')) as device_functions;
