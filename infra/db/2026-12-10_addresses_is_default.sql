-- Saved addresses: remember which one is the customer's default.
-- Until now this lived only in the browser (localStorage), so it was lost on
-- another device. Safe to run more than once.

alter table public.addresses
  add column if not exists is_default boolean not null default false;

-- At most one default address per customer.
create unique index if not exists addresses_one_default_per_user
  on public.addresses (user_id)
  where is_default;
