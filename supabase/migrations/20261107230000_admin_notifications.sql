create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('Report', 'Security', 'Signup', 'Admin')),
  title text not null,
  detail text not null,
  href text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_notification_reads (
  notification_id uuid not null references public.admin_notifications(id) on delete cascade,
  administrator_id uuid not null references public.profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (notification_id, administrator_id)
);

alter table public.admin_notifications enable row level security;
alter table public.admin_notification_reads enable row level security;

revoke all privileges on table public.admin_notifications from public, anon, authenticated;
revoke all privileges on table public.admin_notification_reads from public, anon, authenticated;
grant all privileges on table public.admin_notifications to service_role;
grant all privileges on table public.admin_notification_reads to service_role;

create index if not exists admin_notifications_created_at_idx
  on public.admin_notifications (created_at desc);

create index if not exists admin_notification_reads_admin_idx
  on public.admin_notification_reads (administrator_id, notification_id);
