alter table public.profiles
  add column if not exists account_type text not null default 'player',
  add column if not exists phone text not null default '',
  add column if not exists birth_date date,
  add column if not exists skill_level text,
  add column if not exists interests text[] not null default '{}',
  add column if not exists bio text not null default '',
  add column if not exists avatar_url text,
  add column if not exists social_links jsonb not null default '{}'::jsonb,
  add column if not exists onboarding_completed boolean not null default false,
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists marketing_consent boolean not null default false;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_account_type_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_account_type_check
      check (account_type in ('player', 'streamer', 'developer', 'designer', 'organizer', 'company', 'university')) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_skill_level_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_skill_level_check
      check (skill_level is null or skill_level in ('beginner', 'intermediate', 'advanced', 'professional')) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_username_length'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_username_length
      check (length(username) <= 30) not valid;
  end if;
end;
$$;

create unique index if not exists profiles_username_unique
  on public.profiles (lower(username))
  where username <> '';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Avatars are publicly readable" on storage.objects;
create policy "Avatars are publicly readable"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'avatars');

drop policy if exists "Users can upload their own avatar" on storage.objects;
create policy "Users can upload their own avatar"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users can update their own avatar" on storage.objects;
create policy "Users can update their own avatar"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users can delete their own avatar" on storage.objects;
create policy "Users can delete their own avatar"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create or replace function public.initialize_user_dashboard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(new.raw_user_meta_data ->> 'terms_accepted', 'false') <> 'true' then
    raise exception 'terms_required';
  end if;

  insert into public.profiles (id, display_name, username, city, account_type, phone, birth_date, terms_accepted_at, marketing_consent)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    coalesce(new.raw_user_meta_data ->> 'username', ''),
    coalesce(new.raw_user_meta_data ->> 'city', ''),
    case
      when new.raw_user_meta_data ->> 'account_type' in ('player', 'streamer', 'developer', 'designer', 'organizer', 'company', 'university')
        then new.raw_user_meta_data ->> 'account_type'
      else 'player'
    end,
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    nullif(new.raw_user_meta_data ->> 'birth_date', '')::date,
    now(),
    coalesce(new.raw_user_meta_data ->> 'marketing_consent', 'false') = 'true'
  )
  on conflict (id) do nothing;

  insert into public.notification_preferences (user_id, email_enabled, announcements)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'marketing_consent', 'false') = 'true',
    coalesce(new.raw_user_meta_data ->> 'marketing_consent', 'false') = 'true'
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function public.initialize_user_dashboard() from public, anon, authenticated;

drop trigger if exists initialize_user_dashboard on auth.users;
create trigger initialize_user_dashboard
  after insert on auth.users
  for each row execute function public.initialize_user_dashboard();

insert into public.profiles (id, display_name)
select id, coalesce(raw_user_meta_data ->> 'display_name', '')
from auth.users
on conflict (id) do nothing;

insert into public.notification_preferences (user_id)
select id
from auth.users
on conflict (user_id) do nothing;
