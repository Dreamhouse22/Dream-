# DREAM HOUSE — Full Corporate System

Mobile-first company workspace for DREAM HOUSE, built on the existing GitHub Pages + Supabase project.

## Included areas
- Existing property inventory and client CRM (preserved)
- Deals and sales pipeline
- Team tasks and follow-up
- Viewings and appointments
- Finance ledger and commissions (owner/manager only)
- Company analytics
- Team roles, audit history, PDF property/client reports, and CSV exports

## Deployment
1. Keep the existing Supabase project and existing property/client tables.
2. In Supabase SQL Editor, run `FULL-CORPORATE-MIGRATION.sql` once.
3. Replace the files in the existing GitHub Pages repository with the contents of this ZIP.
4. Wait for GitHub Pages to deploy, then refresh Safari.
5. Create employee Auth accounts in Supabase Authentication → Users. The existing auth trigger creates each team membership as `agent`; adjust roles from the owner's Team page.

Read `START-HERE-AR.md` for the Arabic step-by-step instructions and important limitations.

The migration is additive and does not delete existing property/client data. The browser build has been syntax-checked; a live end-to-end test still requires running the SQL migration and signing in with real Supabase accounts.
