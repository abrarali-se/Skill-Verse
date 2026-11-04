-- Turns user_skills into full listings: visibility, availability, session format and views.
-- Also settles the allowed values for skill levels and profile visibility.

alter table public.user_skills
  add column if not exists visibility text not null default 'public',
  add column if not exists availability text[] not null default '{}',
  add column if not exists session_format text not null default 'either',
  add column if not exists view_count integer not null default 0;

do $$
declare
  existing record;
begin
  -- Old checks may use different values, so they are replaced below.
  for existing in
    select conrelid::regclass as table_name, conname
    from pg_constraint
    where contype = 'c'
      and (
        (conrelid = 'public.user_skills'::regclass and pg_get_constraintdef(oid) ilike '%experience_level%')
        or (conrelid = 'public.user_preferences'::regclass and pg_get_constraintdef(oid) ilike '%profile_visibility%')
      )
  loop
    execute format('alter table %s drop constraint %I', existing.table_name, existing.conname);
  end loop;
end;
$$;

alter table public.user_skills
  add constraint user_skills_experience_level_check
    check (experience_level in ('beginner', 'intermediate', 'advanced', 'expert')),
  add constraint user_skills_visibility_check
    check (visibility in ('public', 'hidden')),
  add constraint user_skills_session_format_check
    check (session_format in ('video', 'chat', 'either')),
  add constraint user_skills_availability_check
    check (availability <@ array['weekdays', 'weeknights', 'weekends', 'flexible']::text[]),
  add constraint user_skills_view_count_check
    check (view_count >= 0);

alter table public.user_preferences
  add constraint user_preferences_profile_visibility_check
    check (profile_visibility in ('public', 'private'));

-- One listing per skill and direction for each person.
create unique index if not exists user_skills_user_skill_type_key
  on public.user_skills (user_id, skill_id, type);

-- Speeds up "how many people want this skill" and the future matching.
create index if not exists user_skills_demand_idx
  on public.user_skills (skill_id, type, visibility);
