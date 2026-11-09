-- Built to stay fast with very large tables (a million listings, 100k messages in a chat).
--
-- Explore: one database call returns the next page of listings. It skips banned, private
-- and blocked members inside the database, instead of the server loading all of them first,
-- and pages with a cursor (the last item's time and id) instead of an offset, so page 500
-- is as quick as page 1.

-- 1. Fast "contains" search on skill names.
create extension if not exists pg_trgm with schema extensions;
create index if not exists skills_name_trgm_idx on public.skills using gin (name extensions.gin_trgm_ops);

-- 2. The feed reads live listings newest first.
create index if not exists user_skills_feed_idx
  on public.user_skills (created_at desc, id desc)
  where archived_at is null and moderation_status = 'active' and visibility = 'public';

-- 3. Lookups the feed and chats do for every row.
create index if not exists user_preferences_private_idx on public.user_preferences (user_id) where profile_visibility = 'private';
create index if not exists profiles_banned_idx on public.profiles (id) where is_banned = true;
create index if not exists blocks_blocker_idx on public.blocks (blocker_id);
create index if not exists blocks_blocked_user_idx on public.blocks (blocked_user_id);
create index if not exists chat_message_hides_user_idx on public.chat_message_hides (user_id, message_id);

-- 4. One page of the explore feed for a member.
create or replace function public.explore_feed(
  p_user uuid,
  p_type text default null,
  p_query text default null,
  p_category text default null,
  p_level text default null,
  p_availability text default null,
  p_before_at timestamptz default null,
  p_before_id uuid default null,
  p_limit integer default 24
)
returns table (id uuid, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id, l.created_at
  from public.user_skills l
  join public.skills s on s.id = l.skill_id
  join public.profiles p on p.id = l.user_id
  where l.archived_at is null
    and l.moderation_status = 'active'
    and l.visibility = 'public'
    and l.user_id <> p_user
    and coalesce(p.is_banned, false) = false
    and not exists (
      select 1 from public.user_preferences up
      where up.user_id = l.user_id and up.profile_visibility = 'private'
    )
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = p_user and coalesce(b.blocked_user_id, b.blocked_id) = l.user_id)
         or (b.blocker_id = l.user_id and coalesce(b.blocked_user_id, b.blocked_id) = p_user)
    )
    and (p_type is null or l.type = p_type)
    and (p_query is null or s.name ilike '%' || p_query || '%')
    and (p_category is null or s.category = p_category)
    and (p_level is null or l.experience_level = p_level)
    and (p_availability is null or p_availability = any (l.availability))
    and (p_before_at is null or (l.created_at, l.id) < (p_before_at, p_before_id))
  order by l.created_at desc, l.id desc
  limit least(greatest(p_limit, 1), 60);
$$;

revoke execute on function public.explore_feed(uuid, text, text, text, text, text, timestamptz, uuid, integer) from public, anon, authenticated;
grant execute on function public.explore_feed(uuid, text, text, text, text, text, timestamptz, uuid, integer) to service_role;

-- 5. Check: the function and the new indexes exist.
select 'explore_feed' as name, exists (select 1 from pg_proc where proname = 'explore_feed') as ready
union all
select indexname, true from pg_indexes
where schemaname = 'public'
  and indexname in ('skills_name_trgm_idx', 'user_skills_feed_idx', 'user_preferences_private_idx', 'profiles_banned_idx', 'blocks_blocker_idx', 'blocks_blocked_user_idx', 'chat_message_hides_user_idx');
