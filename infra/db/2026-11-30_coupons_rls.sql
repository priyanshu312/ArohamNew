-- Lock down coupons table: only backend/admin service-role may read or write coupons.
-- Prevents client browsers from enumerating all active coupon codes via Supabase REST.
alter table public.coupons enable row level security;

revoke all on public.coupons from anon, authenticated;
drop policy if exists "coupons_public_read" on public.coupons;
drop policy if exists "Enable read access for all users" on public.coupons;
