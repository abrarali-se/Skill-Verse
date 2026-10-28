create table if not exists public.user_auth_management (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'user' check (role in ('user', 'admin')),
  account_status text not null default 'active'
    check (account_status in ('active', 'suspended', 'deleted')),
  email_verified boolean not null default false,
  providers text[] not null default '{}',
  profile_completed boolean not null default false,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists user_auth_management_email_idx
  on public.user_auth_management (lower(email));

create or replace function public.sync_user_auth_management()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_role text;
begin
  select role into profile_role
  from public.profiles
  where id = new.id;

  insert into public.user_auth_management (
    user_id,
    email,
    role,
    email_verified,
    providers,
    profile_completed
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(profile_role, 'user'),
    new.email_confirmed_at is not null,
    coalesce(array(select jsonb_array_elements_text(
      coalesce(new.raw_app_meta_data -> 'providers', '[]'::jsonb)
    )), '{}'),
    coalesce((new.raw_user_meta_data ->> 'profile_completed')::boolean, false)
  )
  on conflict (user_id) do update set
    email = excluded.email,
    email_verified = excluded.email_verified,
    providers = excluded.providers,
    profile_completed = excluded.profile_completed,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_management_sync on auth.users;
create trigger on_auth_user_management_sync
  after insert or update of email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data
  on auth.users
  for each row execute function public.sync_user_auth_management();

create or replace function public.sync_profile_auth_management()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.user_auth_management
  set role = case when new.role = 'admin' then 'admin' else 'user' end,
      updated_at = now()
  where user_id = new.id;
  return new;
end;
$$;

drop trigger if exists on_profile_auth_management_sync on public.profiles;
create trigger on_profile_auth_management_sync
  after insert or update of role on public.profiles
  for each row execute function public.sync_profile_auth_management();

insert into public.user_auth_management (
  user_id,
  email,
  role,
  email_verified,
  providers,
  profile_completed
)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(p.role, 'user'),
  u.email_confirmed_at is not null,
  coalesce(array(select jsonb_array_elements_text(
    coalesce(u.raw_app_meta_data -> 'providers', '[]'::jsonb)
  )), '{}'),
  coalesce((u.raw_user_meta_data ->> 'profile_completed')::boolean, false)
from auth.users u
left join public.profiles p on p.id = u.id
on conflict (user_id) do update set
  email = excluded.email,
  role = excluded.role,
  email_verified = excluded.email_verified,
  providers = excluded.providers,
  profile_completed = excluded.profile_completed,
  updated_at = now();

alter table public.user_auth_management enable row level security;

drop policy if exists "Users can read their auth management record"
  on public.user_auth_management;
create policy "Users can read their auth management record"
  on public.user_auth_management for select
  using (auth.uid() = user_id);
