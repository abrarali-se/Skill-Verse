create index if not exists user_auth_management_email_exact_idx
  on public.user_auth_management (email);

alter table public.user_auth_management enable row level security;

revoke all privileges
  on table public.user_auth_management
  from public, anon, authenticated;

grant select (email)
  on table public.user_auth_management
  to anon, authenticated;

grant select (email, role, account_status, email_verified, providers)
  on table public.user_auth_management
  to service_role;

drop policy if exists "Users can read their auth management record"
  on public.user_auth_management;

create policy "Public can read registered email addresses"
  on public.user_auth_management
  for select
  to anon, authenticated
  using (true);
