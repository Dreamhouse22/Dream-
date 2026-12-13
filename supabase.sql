-- DREAM HOUSE | Company workspace, roles and row-level security
-- Safe to re-run. Existing property/client rows are preserved.
-- Owner account: dam572877@gmail.com
create extension if not exists pgcrypto;

create table if not exists public.dh_properties (
  id text primary key, data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.dh_clients (
  id text primary key, data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.dh_team_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role text not null default 'agent' check (role in ('owner','manager','agent','viewer')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.dh_audit_log (
  id bigint generated always as identity primary key,
  table_name text not null, record_id text not null, action text not null,
  actor_id uuid, actor_email text, changed_at timestamptz not null default now()
);

create or replace function public.dh_current_role()
returns text language sql stable security definer set search_path=public,auth as $$
  select case
    when lower(coalesce(auth.jwt()->>'email',''))='dam572877@gmail.com' then 'owner'
    else coalesce((select role from public.dh_team_members where user_id=auth.uid() and active=true),'viewer')
  end;
$$;
revoke all on function public.dh_current_role() from public;
grant execute on function public.dh_current_role() to authenticated;

create or replace function public.dh_handle_new_user()
returns trigger language plpgsql security definer set search_path=public,auth as $$
begin
  insert into public.dh_team_members(user_id,email,full_name,role,active)
  values(new.id,lower(new.email),coalesce(new.raw_user_meta_data->>'full_name',''),
    case when lower(new.email)='dam572877@gmail.com' then 'owner' else 'agent' end,true)
  on conflict(user_id) do update set email=excluded.email;
  return new;
end;
$$;
drop trigger if exists dh_auth_user_created on auth.users;
create trigger dh_auth_user_created after insert on auth.users for each row execute function public.dh_handle_new_user();

-- Backfill already-created Auth users, including the confirmed company owner.
insert into public.dh_team_members(user_id,email,full_name,role,active)
select id,lower(email),coalesce(raw_user_meta_data->>'full_name',''),
  case when lower(email)='dam572877@gmail.com' then 'owner' else 'agent' end,true
from auth.users where email is not null
on conflict(user_id) do update set email=excluded.email,
  role=case when lower(excluded.email)='dam572877@gmail.com' then 'owner' else public.dh_team_members.role end;

alter table public.dh_properties enable row level security;
alter table public.dh_clients enable row level security;
alter table public.dh_team_members enable row level security;
alter table public.dh_audit_log enable row level security;
grant usage on schema public to authenticated;
grant select,insert,update,delete on public.dh_properties,public.dh_clients to authenticated;
grant select,update on public.dh_team_members to authenticated;
grant select on public.dh_audit_log to authenticated;

-- Remove legacy permissive policies before applying role-aware policies.
do $$ declare p record; begin
  for p in select policyname,tablename from pg_policies where schemaname='public' and tablename in ('dh_properties','dh_clients','dh_team_members','dh_audit_log') loop
    execute format('drop policy if exists %I on public.%I',p.policyname,p.tablename);
  end loop;
end $$;

create policy dh_team_read on public.dh_team_members for select to authenticated
  using (public.dh_current_role() in ('owner','manager') or user_id=auth.uid());
create policy dh_team_update_owner on public.dh_team_members for update to authenticated
  using (public.dh_current_role()='owner') with check (public.dh_current_role()='owner');
create policy dh_audit_read_management on public.dh_audit_log for select to authenticated
  using (public.dh_current_role() in ('owner','manager'));

create policy dh_properties_read on public.dh_properties for select to authenticated
  using (public.dh_current_role() in ('owner','manager','agent','viewer'));
create policy dh_properties_insert on public.dh_properties for insert to authenticated
  with check (public.dh_current_role() in ('owner','manager','agent'));
create policy dh_properties_update on public.dh_properties for update to authenticated
  using (public.dh_current_role() in ('owner','manager','agent'))
  with check (public.dh_current_role() in ('owner','manager','agent'));
create policy dh_properties_delete on public.dh_properties for delete to authenticated
  using (public.dh_current_role() in ('owner','manager'));

create policy dh_clients_read on public.dh_clients for select to authenticated
  using (public.dh_current_role() in ('owner','manager','agent','viewer'));
create policy dh_clients_insert on public.dh_clients for insert to authenticated
  with check (public.dh_current_role() in ('owner','manager','agent'));
create policy dh_clients_update on public.dh_clients for update to authenticated
  using (public.dh_current_role() in ('owner','manager','agent'))
  with check (public.dh_current_role() in ('owner','manager','agent'));
create policy dh_clients_delete on public.dh_clients for delete to authenticated
  using (public.dh_current_role() in ('owner','manager'));

create or replace function public.dh_log_company_change() returns trigger
language plpgsql security definer set search_path=public,auth as $$
declare rid text; act text;
begin
  if tg_op='UPDATE' and new.data is not distinct from old.data then return new; end if;
  if tg_op='DELETE' then rid=old.id; act='DELETE';
  elsif tg_op='INSERT' then rid=new.id; act='INSERT';
  else rid=new.id; act='UPDATE'; end if;
  insert into public.dh_audit_log(table_name,record_id,action,actor_id,actor_email)
  values(tg_table_name,rid,act,auth.uid(),lower(coalesce(auth.jwt()->>'email','')));
  if tg_op='DELETE' then return old; else return new; end if;
end; $$;
drop trigger if exists dh_properties_audit on public.dh_properties;
create trigger dh_properties_audit after insert or update or delete on public.dh_properties for each row execute function public.dh_log_company_change();
drop trigger if exists dh_clients_audit on public.dh_clients;
create trigger dh_clients_audit after insert or update or delete on public.dh_clients for each row execute function public.dh_log_company_change();

create or replace function public.dh_set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at=now(); return new; end; $$;
drop trigger if exists dh_properties_updated_at on public.dh_properties;
create trigger dh_properties_updated_at before update on public.dh_properties for each row execute function public.dh_set_updated_at();
drop trigger if exists dh_clients_updated_at on public.dh_clients;
create trigger dh_clients_updated_at before update on public.dh_clients for each row execute function public.dh_set_updated_at();
drop trigger if exists dh_team_updated_at on public.dh_team_members;
create trigger dh_team_updated_at before update on public.dh_team_members for each row execute function public.dh_set_updated_at();

insert into storage.buckets(id,name,public) values('dh-property-images','dh-property-images',true)
on conflict(id) do update set public=true;
drop policy if exists dh_property_images_public_read on storage.objects;
drop policy if exists dh_property_images_auth_insert on storage.objects;
drop policy if exists dh_property_images_auth_update on storage.objects;
drop policy if exists dh_property_images_auth_delete on storage.objects;
create policy dh_property_images_public_read on storage.objects for select using(bucket_id='dh-property-images');
create policy dh_property_images_team_insert on storage.objects for insert to authenticated
  with check(bucket_id='dh-property-images' and public.dh_current_role() in ('owner','manager','agent'));
create policy dh_property_images_team_update on storage.objects for update to authenticated
  using(bucket_id='dh-property-images' and public.dh_current_role() in ('owner','manager','agent'))
  with check(bucket_id='dh-property-images' and public.dh_current_role() in ('owner','manager','agent'));
create policy dh_property_images_manager_delete on storage.objects for delete to authenticated
  using(bucket_id='dh-property-images' and public.dh_current_role() in ('owner','manager'));

notify pgrst,'reload schema';
