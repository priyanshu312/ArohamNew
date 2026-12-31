-- 31 Dec 2026: two tables were too open to the public (anon) key that ships in
-- the website.
--
-- 1. admin_portal_users had a policy FOR ALL TO public USING (true), plus
--    INSERT/UPDATE/DELETE grants for anon and authenticated. Only the backend
--    (service role, which bypasses row security) needs this table, so the
--    policy and grants go. Row security stays on with no policy.
-- 2. astrologers is readable by everyone ("Public astrologers read"), which is
--    fine for the public profile but also exposed email and phone. The browser
--    now reads named columns only, and the sign-in check goes through
--    GET /api/auth/astrologer-by-email. So anon and authenticated get SELECT on
--    every column except email and phone.
--    Note: a new astrologers column is not readable from the browser until it
--    is added to the grant below. The backend is not affected.

begin;

drop policy if exists "Service Role full access on admin_portal_users" on public.admin_portal_users;
revoke all on public.admin_portal_users from anon, authenticated;

revoke select on public.astrologers from anon, authenticated;
grant select (
  id, title, experience_years, specialties, languages, rating, consultations_count,
  is_online, bio, price_per_min, avatar_url, updated_at, full_name, role, status,
  last_active_at, working_hours, is_premium, consultation_fee, weekly_slots, topics
) on public.astrologers to anon, authenticated;

commit;
