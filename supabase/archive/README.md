# Archived SQL — do not run for a fresh setup

These files are kept only as history of how the production schema evolved.

- `legacy-root/` — scattered schema and column-update scripts that used to
  live in the repository root. Some tables/columns were created directly in
  Supabase and never had a script here.
- `step-1/` — the original Step 1 / Step 1b role, RLS, ownership and
  rollback scripts. Their final behavior is consolidated into
  `../migrations/20270101000100_security_roles_ownership.sql`.

For a new Supabase project, run only the ordered files in
`../migrations/`, following the setup order in the repository README.
Do not rerun the baseline migration as an upgrade on production.
