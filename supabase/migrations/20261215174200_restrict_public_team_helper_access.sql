drop policy if exists "Team members are readable" on public.team_members;

create policy "Active team members are publicly readable"
  on public.team_members for select to anon
  using (status = 'active');

create policy "Team members are readable by authenticated users"
  on public.team_members for select to authenticated
  using (
    status = 'active'
    or user_id = (select auth.uid())
    or public.is_team_captain(team_id)
    or (select public.is_admin())
  );

revoke execute on function public.is_team_captain(bigint) from anon;
