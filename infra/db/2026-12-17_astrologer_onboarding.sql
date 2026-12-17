-- Astrologer onboarding (docs/astrologers/astrologer-improvements-plan.md, PR 1).
-- Additive except for three browser write rules that nothing in the site uses.

-- Topics an astrologer helps with (Marriage, Career & Job, ...), next to the
-- methods they practise (astrologers.specialties).
alter table public.astrologers add column if not exists topics text[] not null default '{}';
alter table public.astrologer_applications add column if not exists topics text[];
-- Which version of the Astrologer Partner Agreement the applicant accepted.
alter table public.astrologer_applications add column if not exists agreement_version text;

-- Profile changes waiting for an admin. The live value in `astrologers` stays
-- as it is until a change is approved. Only the backend (service role) reads
-- or writes this table: row-level security is on with no rules.
create table if not exists public.astrologer_profile_changes (
  id uuid primary key default gen_random_uuid(),
  astrologer_id uuid not null,
  field text not null check (field in (
    'avatar_url', 'full_name', 'bio', 'title', 'experience_years',
    'specialties', 'topics', 'languages'
  )),
  old_value jsonb,
  new_value jsonb not null,
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'REJECTED', 'REPLACED')),
  reason text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text
);
create index if not exists astrologer_profile_changes_pending
  on public.astrologer_profile_changes (astrologer_id, field) where status = 'PENDING';
alter table public.astrologer_profile_changes enable row level security;

-- Astrologers used to be able to write their own `astrologers` row and their
-- own earnings straight from the browser, which would skip profile review and
-- let anyone add earnings to their payout. The site never does either; the
-- backend writes both with the service role.
drop policy if exists astrologers_self_insert on public.astrologers;
drop policy if exists astrologers_self_update on public.astrologers;
drop policy if exists astrologer_transactions_self_insert on public.astrologer_transactions;

-- Profile photos are files in Storage, not text in the database.
insert into storage.buckets (id, name, public)
values ('astrologer-photos', 'astrologer-photos', true)
on conflict (id) do nothing;
