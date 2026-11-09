-- Security hardening.
--
-- The app writes to the database only from the server (service role) or through
-- security-definer functions such as send_chat_message. The browser only reads,
-- for realtime updates. So signed-in users and visitors lose every direct write,
-- which stops anyone from skipping the API's checks by calling the database API
-- with the public key (for example restoring a listing an admin removed).

-- 1. No direct writes from the browser on any table in the public schema.
do $$
declare
  t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke insert, update, delete, truncate on table public.%I from anon, authenticated', t.tablename);
  end loop;
end $$;

-- Tables created later start the same way. A Part 2 feature that really needs a
-- browser write must grant it explicitly, with a policy that checks the row.
alter default privileges in schema public revoke insert, update, delete, truncate on tables from anon, authenticated;

-- 2. Listings: a signed-in user sees live public listings, their own, and admins see all.
--    Before, every listing was readable, including hidden, archived and removed ones.
drop policy if exists "Anyone can view user skills" on public.user_skills;
drop policy if exists "Members read live listings and their own" on public.user_skills;
create policy "Members read live listings and their own"
  on public.user_skills
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (archived_at is null and moderation_status = 'active' and visibility = 'public')
    or (select public.is_admin())
  );

-- 3. Profiles: private profiles are hidden from other members, and visitors read none.
--    Before, anyone could read every profile's public columns, private or not.
revoke select on table public.profiles from anon;

-- Members can only read their own preferences row, so the policy asks this function,
-- which reads the setting with the owner's rights and reveals nothing else.
create or replace function public.is_profile_private(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_preferences p
    where p.user_id = p_user_id and p.profile_visibility = 'private'
  );
$$;
revoke execute on function public.is_profile_private(uuid) from public, anon;
grant execute on function public.is_profile_private(uuid) to authenticated, service_role;

drop policy if exists "Public profile fields are readable" on public.profiles;
drop policy if exists "Members read public profiles and their own" on public.profiles;
create policy "Members read public profiles and their own"
  on public.profiles
  for select
  to authenticated
  using (
    id = (select auth.uid())
    or (select public.is_admin())
    or not public.is_profile_private(id)
  );

-- 4. Database functions the app doesn't call can't be called from the browser either.
--    The server (service role) keeps access. is_admin stays callable because policies use it,
--    and send_chat_message stays callable because the chat sends through it.
do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as signature
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('create_swap_request', 'respond_to_swap_request', 'cancel_swap_request', 'moderate_swap_offer', 'get_my_private_profile')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.signature);
    execute format('grant execute on function %s to service_role', f.signature);
  end loop;
end $$;

-- 5. Check: the insert, update and delete columns should all be false.
select
  c.relname as table_name,
  has_table_privilege('authenticated', c.oid, 'select') as authenticated_select,
  has_table_privilege('authenticated', c.oid, 'insert') as authenticated_insert,
  has_table_privilege('authenticated', c.oid, 'update') as authenticated_update,
  has_table_privilege('authenticated', c.oid, 'delete') as authenticated_delete,
  has_table_privilege('anon', c.oid, 'insert') as anon_insert
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by 1;
