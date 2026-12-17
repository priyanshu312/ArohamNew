-- Astrologer earnings: 70% of each paid slot, 10% commission on products
-- recommended in chat, weekly payouts recorded by hand.
-- Plan: docs/astrologers/astrologer-improvements-plan.md (PR 3).
-- Tested by backend/tests/astrologerEarningsSql.test.js (runs this file in PGlite).

-- 1. Payouts: one row per bank transfer to an astrologer.
create table if not exists public.astrologer_payouts (
  id uuid primary key default gen_random_uuid(),
  astrologer_id uuid not null references public.astrologers(id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  utr text not null check (length(trim(utr)) > 0),
  period_end timestamptz not null,
  paid_by text,
  created_at timestamptz not null default now()
);
create index if not exists astrologer_payouts_astrologer_idx on public.astrologer_payouts (astrologer_id, created_at desc);
alter table public.astrologer_payouts enable row level security;
revoke all on public.astrologer_payouts from anon, authenticated;

-- 2. Consultation earnings (astrologer_transactions): one row per paid slot
--    booking, recording the split. session_id points at chat_sessions, so the
--    booking gets its own column; the unique index means a booking is never
--    earned twice.
alter table public.astrologer_transactions
  add column if not exists gross_amount numeric(12, 2),
  add column if not exists share_percent numeric(5, 2),
  add column if not exists payout_id uuid references public.astrologer_payouts(id),
  add column if not exists slot_booking_id uuid references public.slot_bookings(id) on delete set null;
drop index if exists public.astrologer_transactions_session_uniq;
create unique index if not exists astrologer_transactions_slot_booking_uniq
  on public.astrologer_transactions (slot_booking_id);

-- 3. Product commissions: one row per order item bought within the window
--    after an astrologer recommended it in chat. Amounts are in rupees.
create table if not exists public.astrologer_commissions (
  id uuid primary key default gen_random_uuid(),
  astrologer_id uuid not null references public.astrologers(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  order_item_id bigint not null unique references public.order_items(id) on delete cascade,
  product_id bigint not null,
  product_name text,
  chat_message_id uuid,
  buyer_id text not null,
  base_amount numeric(12, 2) not null,
  rate numeric(5, 4) not null,
  amount numeric(12, 2) not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending', 'payable', 'reversed', 'paid')),
  payable_at timestamptz,
  payout_id uuid references public.astrologer_payouts(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists astrologer_commissions_astrologer_idx on public.astrologer_commissions (astrologer_id, status);
create index if not exists astrologer_commissions_order_idx on public.astrologer_commissions (order_id);
alter table public.astrologer_commissions enable row level security;
revoke all on public.astrologer_commissions from anon, authenticated;

-- 4. Commissions follow the order: delivered → payable; cancelled or payment
--    failed → reversed. A trigger, so every path (customer cancel, Shiprocket
--    webhook, failed payment, admin) is covered. Paid commissions never change.
create or replace function public.astrologer_commissions_follow_order()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if new.status is not distinct from old.status then
    return new;
  end if;
  if new.status = 'DELIVERED' then
    update public.astrologer_commissions
       set status = 'payable', payable_at = now(), updated_at = now()
     where order_id = new.id and status = 'pending';
  elsif new.status in ('CANCELLED', 'PAYMENT_FAILED') then
    update public.astrologer_commissions
       set status = 'reversed', updated_at = now()
     where order_id = new.id and status in ('pending', 'payable');
  end if;
  return new;
end
$$;
revoke all on function public.astrologer_commissions_follow_order() from public, anon, authenticated;
drop trigger if exists astrologer_commissions_follow_order on public.orders;
create trigger astrologer_commissions_follow_order
  after update of status on public.orders
  for each row execute function public.astrologer_commissions_follow_order();

-- A refund (customer cancel of a paid order, or a paid parcel returned)
-- reverses the commission too.
create or replace function public.astrologer_commissions_follow_refund()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if new.status is distinct from old.status and new.status in ('REFUND_PENDING', 'REFUNDED') then
    update public.astrologer_commissions
       set status = 'reversed', updated_at = now()
     where order_id = new.order_id and status in ('pending', 'payable');
  end if;
  return new;
end
$$;
revoke all on function public.astrologer_commissions_follow_refund() from public, anon, authenticated;
drop trigger if exists astrologer_commissions_follow_refund on public.payments;
create trigger astrologer_commissions_follow_refund
  after update of status on public.payments
  for each row execute function public.astrologer_commissions_follow_refund();

-- 5. Mark a payout as paid, all or nothing. Every item must belong to the
--    astrologer, be payable and unpaid, or nothing is recorded, so the same
--    earning can never be paid twice (two admins, a double click).
create or replace function public.record_astrologer_payout(
  p_astrologer uuid,
  p_utr text,
  p_period_end timestamptz,
  p_transaction_ids uuid[],
  p_commission_ids uuid[],
  p_paid_by text
)
returns public.astrologer_payouts
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  tx_ids uuid[] := coalesce(p_transaction_ids, '{}');
  cm_ids uuid[] := coalesce(p_commission_ids, '{}');
  tx_count int;
  cm_count int;
  tx_total numeric;
  cm_total numeric;
  payout public.astrologer_payouts;
begin
  if coalesce(trim(p_utr), '') = '' then
    raise exception 'Enter the bank reference (UTR) for this transfer.';
  end if;

  perform 1 from public.astrologer_transactions where id = any(tx_ids) for update;
  perform 1 from public.astrologer_commissions where id = any(cm_ids) for update;

  select count(*), coalesce(sum(amount), 0) into tx_count, tx_total
    from public.astrologer_transactions
   where id = any(tx_ids) and astrologer_id = p_astrologer
     and payout_id is null and status = 'Settled';
  select count(*), coalesce(sum(amount), 0) into cm_count, cm_total
    from public.astrologer_commissions
   where id = any(cm_ids) and astrologer_id = p_astrologer
     and payout_id is null and status = 'payable';

  if tx_count <> cardinality(tx_ids) or cm_count <> cardinality(cm_ids) then
    raise exception 'Some of these earnings were already paid or are no longer payable. Refresh and try again.';
  end if;
  if tx_total + cm_total <= 0 then
    raise exception 'Nothing to pay.';
  end if;

  insert into public.astrologer_payouts (astrologer_id, amount, utr, period_end, paid_by)
  values (p_astrologer, tx_total + cm_total, trim(p_utr), p_period_end, p_paid_by)
  returning * into payout;

  update public.astrologer_transactions set payout_id = payout.id, status = 'Paid' where id = any(tx_ids);
  update public.astrologer_commissions set payout_id = payout.id, status = 'paid', updated_at = now() where id = any(cm_ids);

  return payout;
end
$$;
revoke all on function public.record_astrologer_payout(uuid, text, timestamptz, uuid[], uuid[], text) from public, anon, authenticated;
grant execute on function public.record_astrologer_payout(uuid, text, timestamptz, uuid[], uuid[], text) to service_role;
