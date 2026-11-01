alter table public.profiles enable row level security;

revoke all privileges
  on table public.profiles
  from public, anon, authenticated;

grant select (
  id,
  username,
  full_name,
  display_name,
  avatar_url,
  headline,
  bio,
  location,
  trust_score,
  avg_swap_rating,
  total_swap_sessions,
  created_at
)
  on table public.profiles
  to anon, authenticated;

grant update (display_name, username, bio, avatar_url)
  on table public.profiles
  to authenticated;

drop policy if exists "Public profile fields are readable"
  on public.profiles;
drop policy if exists "Anyone can view profiles"
  on public.profiles;
create policy "Public profile fields are readable"
  on public.profiles
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can update own profiles"
  on public.profiles;
drop policy if exists "Authenticated users update their own profile"
  on public.profiles;
create policy "Authenticated users update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);
