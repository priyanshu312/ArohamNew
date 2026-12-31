-- Free Kundli: one per account.
-- Plan: docs/kundli/plan.md. Used by backend/services/kundli/reports.js.
--
-- One row per account that has made (or is making) its free Kundli. No birth
-- details are kept: only who and when. To give someone another report, delete
-- their row.
--
-- user_id is text, not a uuid with a foreign key: requireAuth can hand the
-- route a Firebase uid as well as a users.id.
create table if not exists public.kundli_reports (
  user_id text primary key,
  status text not null default 'pending' check (status in ('pending', 'done')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- Only the backend (service role) reads or writes it.
alter table public.kundli_reports enable row level security;
revoke all on public.kundli_reports from anon, authenticated;
