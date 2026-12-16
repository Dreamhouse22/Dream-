-- DREAM HOUSE V9 | additive enterprise operations migration
-- Safe/additive: does not alter or delete existing property/client data. Run ONCE in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.dh_tasks (id text primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
create table if not exists public.dh_deals (id text primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
create table if not exists public.dh_finance (id text primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
create table if not exists public.dh_branches (id text primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());

grant select,insert,update,delete on public.dh_tasks,public.dh_deals,public.dh_finance,public.dh_branches to authenticated;
alter table public.dh_tasks enable row level security;
alter table public.dh_deals enable row level security;
alter table public.dh_finance enable row level security;
alter table public.dh_branches enable row level security;

drop policy if exists dh_tasks_read on public.dh_tasks;
drop policy if exists dh_tasks_insert on public.dh_tasks;
drop policy if exists dh_tasks_update on public.dh_tasks;
drop policy if exists dh_tasks_delete on public.dh_tasks;
create policy dh_tasks_read on public.dh_tasks for select to authenticated using (public.dh_current_role() in ('owner','manager') or lower(coalesce(data->>'assignedTo',''))=lower(coalesce(auth.jwt()->>'email','')) or lower(coalesce(data->>'createdBy',''))=lower(coalesce(auth.jwt()->>'email','')));
create policy dh_tasks_insert on public.dh_tasks for insert to authenticated with check (public.dh_current_role() in ('owner','manager','agent') and lower(coalesce(data->>'createdBy',''))=lower(coalesce(auth.jwt()->>'email','')));
create policy dh_tasks_update on public.dh_tasks for update to authenticated using (public.dh_current_role() in ('owner','manager') or lower(coalesce(data->>'assignedTo',''))=lower(coalesce(auth.jwt()->>'email','')) or lower(coalesce(data->>'createdBy',''))=lower(coalesce(auth.jwt()->>'email',''))) with check (public.dh_current_role() in ('owner','manager','agent'));
create policy dh_tasks_delete on public.dh_tasks for delete to authenticated using (public.dh_current_role() in ('owner','manager') or lower(coalesce(data->>'createdBy',''))=lower(coalesce(auth.jwt()->>'email','')));

drop policy if exists dh_deals_read on public.dh_deals;
drop policy if exists dh_deals_insert on public.dh_deals;
drop policy if exists dh_deals_update on public.dh_deals;
drop policy if exists dh_deals_delete on public.dh_deals;
create policy dh_deals_read on public.dh_deals for select to authenticated using (public.dh_current_role() in ('owner','manager') or lower(coalesce(data->>'assignedTo',''))=lower(coalesce(auth.jwt()->>'email','')) or lower(coalesce(data->>'createdBy',''))=lower(coalesce(auth.jwt()->>'email','')));
create policy dh_deals_insert on public.dh_deals for insert to authenticated with check (public.dh_current_role() in ('owner','manager','agent') and lower(coalesce(data->>'createdBy',''))=lower(coalesce(auth.jwt()->>'email','')));
create policy dh_deals_update on public.dh_deals for update to authenticated using (public.dh_current_role() in ('owner','manager') or lower(coalesce(data->>'assignedTo',''))=lower(coalesce(auth.jwt()->>'email','')) or lower(coalesce(data->>'createdBy',''))=lower(coalesce(auth.jwt()->>'email',''))) with check (public.dh_current_role() in ('owner','manager','agent'));
create policy dh_deals_delete on public.dh_deals for delete to authenticated using (public.dh_current_role() in ('owner','manager'));

drop policy if exists dh_finance_read on public.dh_finance;
drop policy if exists dh_finance_insert on public.dh_finance;
drop policy if exists dh_finance_update on public.dh_finance;
drop policy if exists dh_finance_delete on public.dh_finance;
create policy dh_finance_read on public.dh_finance for select to authenticated using (public.dh_current_role() in ('owner','manager'));
create policy dh_finance_insert on public.dh_finance for insert to authenticated with check (public.dh_current_role() in ('owner','manager'));
create policy dh_finance_update on public.dh_finance for update to authenticated using (public.dh_current_role() in ('owner','manager')) with check (public.dh_current_role() in ('owner','manager'));
create policy dh_finance_delete on public.dh_finance for delete to authenticated using (public.dh_current_role() in ('owner','manager'));

drop policy if exists dh_branches_read on public.dh_branches;
drop policy if exists dh_branches_insert on public.dh_branches;
drop policy if exists dh_branches_update on public.dh_branches;
drop policy if exists dh_branches_delete on public.dh_branches;
create policy dh_branches_read on public.dh_branches for select to authenticated using (public.dh_current_role() in ('owner','manager'));
create policy dh_branches_insert on public.dh_branches for insert to authenticated with check (public.dh_current_role() in ('owner','manager'));
create policy dh_branches_update on public.dh_branches for update to authenticated using (public.dh_current_role() in ('owner','manager')) with check (public.dh_current_role() in ('owner','manager'));
create policy dh_branches_delete on public.dh_branches for delete to authenticated using (public.dh_current_role() in ('owner','manager'));

create or replace function public.dh_set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end; $$;
do $$ declare t text; begin foreach t in array array['dh_tasks','dh_deals','dh_finance','dh_branches'] loop execute format('drop trigger if exists %I on public.%I',t||'_updated_at',t); execute format('create trigger %I before update on public.%I for each row execute function public.dh_set_updated_at()',t||'_updated_at',t); end loop; end $$;

-- Record inserts, updates and deletes for the new modules in the existing company audit log.
do $$ declare t text; begin foreach t in array array['dh_tasks','dh_deals','dh_finance','dh_branches'] loop execute format('drop trigger if exists %I on public.%I',t||'_audit',t); execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.dh_log_company_change()',t||'_audit',t); end loop; end $$;

-- Add new tables to Supabase Realtime when the publication is available.
do $$ declare t text; begin foreach t in array array['dh_tasks','dh_deals','dh_finance','dh_branches'] loop if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then execute format('alter publication supabase_realtime add table public.%I',t); end if; end loop; exception when undefined_object then null; end $$;
notify pgrst,'reload schema';
