alter table public.profiles
  add column if not exists created_at timestamptz;

update public.profiles p
set created_at = u.created_at
from auth.users u
where p.id = u.id and p.created_at is null;

alter table public.profiles
  alter column created_at set default now(),
  alter column created_at set not null;

create index if not exists profiles_created_at_idx on public.profiles (created_at desc);

create or replace function public.get_admin_analytics()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admin_required';
  end if;

  return jsonb_build_object(
    'new_users_30d', (
      select count(*)::integer
      from public.profiles
      where created_at >= now() - interval '30 days'
    ),
    'popular_games', (
      select coalesce(jsonb_agg(jsonb_build_object('name', game, 'count', user_count)), '[]'::jsonb)
      from (
        select game, count(*)::integer as user_count
        from public.profiles p
        cross join lateral unnest(p.favorite_games) as games(game)
        where game <> ''
        group by game
        order by user_count desc, game
        limit 5
      ) ranked_games
    ),
    'top_cities', (
      select coalesce(jsonb_agg(jsonb_build_object('name', city, 'count', user_count)), '[]'::jsonb)
      from (
        select city, count(*)::integer as user_count
        from public.profiles
        where btrim(city) <> ''
        group by city
        order by user_count desc, city
        limit 5
      ) ranked_cities
    )
  );
end;
$$;

revoke all on function public.get_admin_analytics() from public, anon, authenticated;
grant execute on function public.get_admin_analytics() to authenticated;
