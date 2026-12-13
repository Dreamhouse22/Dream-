-- DREAM HOUSE | Enable real-time company sync and full staff editing/deletion
-- Run ONCE in Supabase SQL Editor after the existing supabase.sql setup.
-- Existing property/client records are preserved.

-- Every active employee (agent) may create, edit and delete property/client records.
drop policy if exists dh_properties_delete on public.dh_properties;
create policy dh_properties_delete on public.dh_properties
  for delete to authenticated
  using (public.dh_current_role() in ('owner','manager','agent'));

drop policy if exists dh_clients_delete on public.dh_clients;
create policy dh_clients_delete on public.dh_clients
  for delete to authenticated
  using (public.dh_current_role() in ('owner','manager','agent'));

grant select, insert, update, delete on public.dh_properties, public.dh_clients to authenticated;

-- Allow staff to remove property images as part of deleting/replacing records.
drop policy if exists dh_property_images_manager_delete on storage.objects;
create policy dh_property_images_team_delete on storage.objects
  for delete to authenticated
  using (bucket_id='dh-property-images' and public.dh_current_role() in ('owner','manager','agent'));

-- Supabase Realtime must publish both company data tables.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='dh_properties'
  ) then
    alter publication supabase_realtime add table public.dh_properties;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='dh_clients'
  ) then
    alter publication supabase_realtime add table public.dh_clients;
  end if;
end $$;

notify pgrst, 'reload schema';
