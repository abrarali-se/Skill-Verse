create index if not exists user_auth_management_email_exact_idx
  on public.user_auth_management (email);

grant select (email, role, account_status, email_verified, providers)
  on table public.user_auth_management
  to service_role;
