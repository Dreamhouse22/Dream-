-- DREAM HOUSE | Full Corporate Modules Migration
-- Safe additive migration: does not alter or delete existing property/client data.
-- Run once in Supabase SQL Editor AFTER the existing supabase.sql setup.

create table if not exists public.dh_company_records (
  id text primary key,
  record_type text not null check (record_type in ('deals','tasks','appointments','finance')),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.dh_company_records enable row level security;
grant select, insert, update, delete on public.dh_company_records to authenticated;

drop policy if exists dh_company_records_read on public.dh_company_records;
drop policy if exists dh_company_records_insert on public.dh_company_records;
drop policy if exists dh_company_records_update on public.dh_company_records;
drop policy if exists dh_company_records_delete on public.dh_company_records;

create policy dh_company_records_read on public.dh_company_records
  for select to authenticated
  using (public.dh_current_role() in ('owner','manager','agent','viewer') and (record_type <> 'finance' or public.dh_current_role() in ('owner','manager')));
create policy dh_company_records_insert on public.dh_company_records
  for insert to authenticated
  with check (public.dh_current_role() in ('owner','manager','agent') and (record_type <> 'finance' or public.dh_current_role() in ('owner','manager')));
create policy dh_company_records_update on public.dh_company_records
  for update to authenticated
  using (public.dh_current_role() in ('owner','manager','agent') and (record_type <> 'finance' or public.dh_current_role() in ('owner','manager')))
  with check (public.dh_current_role() in ('owner','manager','agent') and (record_type <> 'finance' or public.dh_current_role() in ('owner','manager')));
create policy dh_company_records_delete on public.dh_company_records
  for delete to authenticated
  using (public.dh_current_role() in ('owner','manager'));

create index if not exists dh_company_records_type_idx on public.dh_company_records(record_type);
create index if not exists dh_company_records_updated_idx on public.dh_company_records(updated_at desc);

create or replace function public.dh_company_record_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at=now(); return new; end; $$;
drop trigger if exists dh_company_records_updated_at on public.dh_company_records;
create trigger dh_company_records_updated_at before update on public.dh_company_records
  for each row execute function public.dh_company_record_updated_at();

-- Keep the activity log useful for management.
create or replace function public.dh_audit_company_record() returns trigger
language plpgsql security definer set search_path=public,auth as $$
declare rid text; act text; rec_type text;
begin
  if tg_op='DELETE' then rid=old.id; rec_type=old.record_type; act='DELETE';
  elsif tg_op='INSERT' then rid=new.id; rec_type=new.record_type; act='INSERT';
  else rid=new.id; rec_type=new.record_type; act='UPDATE'; end if;
  insert into public.dh_audit_log(table_name,record_id,action,actor_id,actor_email)
  values('dh_company_records:'||rec_type,rid,act,auth.uid(),lower(coalesce(auth.jwt()->>'email','')));
  if tg_op='DELETE' then return old; else return new; end if;
end; $$;
drop trigger if exists dh_company_records_audit on public.dh_company_records;
create trigger dh_company_records_audit after insert or update or delete on public.dh_company_records
  for each row execute function public.dh_audit_company_record();

-- Enable live synchronization for all new company records.
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='dh_company_records') then
    alter publication supabase_realtime add table public.dh_company_records;
  end if;
end $$;

notify pgrst,'reload schema';
