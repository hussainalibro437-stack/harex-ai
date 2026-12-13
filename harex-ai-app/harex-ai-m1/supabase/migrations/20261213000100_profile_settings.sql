create policy "profile_update_self"
on public.profiles
for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

grant update (display_name)
on public.profiles
to authenticated;
