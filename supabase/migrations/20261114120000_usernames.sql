-- Usernames: made from the email address, then changeable by the member once a week.
--
-- Rules: 3 to 30 characters, lowercase letters, numbers and underscores only.
-- Emails can contain dots, plus tags and dashes, so "ali.khan+work@gmail.com" becomes "ali_khan".
-- When a username is taken, a number is added: "ali_khan_2".

-- 1. Builds a free username from an email address.
create or replace function public.username_from_email(p_email text, p_user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  base text;
  candidate text;
  n integer := 1;
  reserved constant text[] := array['admin', 'administrator', 'root', 'support', 'help', 'skillverse', 'skill_verse', 'system', 'moderator', 'staff', 'api', 'settings', 'account', 'me', 'null', 'undefined'];
begin
  base := lower(split_part(coalesce(p_email, ''), '@', 1));
  base := split_part(base, '+', 1);                      -- drop "+tag"
  base := regexp_replace(base, '[^a-z0-9]+', '_', 'g');  -- dots, dashes and the rest become "_"
  base := trim(both '_' from base);
  if length(base) < 3 then
    base := 'user_' || coalesce(nullif(base, ''), substr(replace(p_user_id::text, '-', ''), 1, 6));
  end if;
  base := left(base, 24);

  candidate := base;
  while candidate = any (reserved)
     or exists (select 1 from public.profiles p where p.username = candidate and p.id <> p_user_id) loop
    n := n + 1;
    candidate := base || '_' || n;
  end loop;
  return candidate;
end;
$$;

revoke execute on function public.username_from_email(text, uuid) from public, anon, authenticated;

-- 2. New profiles start with that username.
create or replace function public.set_initial_username()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
begin
  select u.email into v_email from auth.users u where u.id = new.id;
  if v_email is not null then
    new.username := public.username_from_email(v_email, new.id);
  end if;
  return new;
end;
$$;

revoke execute on function public.set_initial_username() from public, anon, authenticated;

drop trigger if exists profiles_initial_username on public.profiles;
create trigger profiles_initial_username
  before insert on public.profiles
  for each row execute function public.set_initial_username();

-- 3. Existing members who never chose a username get the email-based one.
--    One at a time, so two members with the same email name get different numbers.
do $$
declare
  r record;
begin
  for r in
    select p.id, u.email
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.last_username_change is null
    order by p.created_at
  loop
    update public.profiles
    set username = public.username_from_email(r.email, r.id)
    where id = r.id;
  end loop;
end $$;

-- 4. The database refuses anything outside the rules.
alter table public.profiles drop constraint if exists profiles_username_format;
alter table public.profiles add constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,30}$') not valid;
alter table public.profiles validate constraint profiles_username_format;

create unique index if not exists profiles_username_unique on public.profiles (username);

-- 5. Check: every member's username follows the rules (no names are shown).
select
  count(*) as members,
  count(*) filter (where username ~ '^[a-z0-9_]{3,30}$') as valid_usernames,
  count(distinct username) as distinct_usernames
from public.profiles;
