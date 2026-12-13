-- DREAM HOUSE | Restrict team directory and activity log to the company owner
-- Run this small migration once in Supabase SQL Editor.
-- Staff retain access to their own membership row so sign-in role checks continue to work.
-- This does not modify property/client records or storage policies.

drop policy if exists dh_team_read on public.dh_team_members;
create policy dh_team_read on public.dh_team_members
for select to authenticated
using (
  lower(coalesce(auth.jwt()->>'email','')) = 'dam572877@gmail.com'
  or user_id = auth.uid()
);

drop policy if exists dh_audit_read_management on public.dh_audit_log;
create policy dh_audit_read_management on public.dh_audit_log
for select to authenticated
using (
  lower(coalesce(auth.jwt()->>'email','')) = 'dam572877@gmail.com'
);
