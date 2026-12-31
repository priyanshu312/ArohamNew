# Open items outside the UI migration

## Before launch
- [ ] **Shiprocket API user:** production logs in as Jatin's API user (`agarwaljatin391@gmail.com`). Create an API user with your own email (Shiprocket → Settings → Additional Settings → API Users → Add New API User), put its email and password in Render (`SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`), then set Jatin's user to Inactive.
- [ ] **Shiprocket login block:** the API user was blocked on 10 Dec after failed logins (a truncated password in the local `.env`). Password reset and user reactivated; still blocked at 11:15 UTC. Check it logs in again before launch.
- [x] **Cancelling a paid order:** done 11 Dec (PR #35): Shiprocket cancel + automatic Razorpay refund. Still needs the live test below.
- [ ] **Supabase database password:** replace the simple one set on 10 Dec with a generated one (Project Settings → Database), and update `SUPABASE_DB_URL` in `backend/.env`.
- [ ] **Unused Supabase project "ArohamNew"** (ap-south-1): check its tables for anything needed, then pause it (project card → ⋮ → Pause project). The live app uses only "Aroham" (`lzzdfsphevmzbkkoskxb`).

- [ ] **Razorpay IP whitelisting:** in the Razorpay dashboard (Account & Settings → API Keys / Security), allow API calls only from the backend's outbound IPs (Render → service → Connect → Outbound IPs). Do it for the live keys.

## After launch
- [ ] **Shipping charge cap:** every order ships free today (no charge in code). Decide a minimum order for free shipping (₹399 was mentioned) and the charge below it; it must be calculated on the server.
- [ ] **Marketing claims** in the agency copy ("lab-certified gemstones", "X-ray certified beads", "energised in your name by a pandit", "an astrologer checks your remedy against your chart"): kept at launch, to be reworded and confirmed later.
- [ ] **Demo product reviews:** add a few to `product_reviews` so ratings show on launch day.
- [ ] **Astrologer reviews** (plan in `docs/reviews/astrologer-reviews-plan.md`): parked 10 Dec until the UI swap is done. Review rule agreed: only customers with a finished paid consultation can review.
- [ ] **Astrologer city** (`astrologers.city`, shown on cards/profile): parked 10 Dec.
- [ ] **Shop "Planet" filter** (agency design): needs a planet on each product. Parked (10 Dec).

- [ ] **Social links:** the agency footer has none, so the old Nakshra links are no longer on the site. Add Ishavya's accounts to `apps/web/src/components/site/SiteFooter.tsx` once they exist.
- [ ] **Coupon `NAKSHRA10`** in the database: rename it to an Ishavya code (SQL update + admin check).
- [ ] **Domains and URLs:** `nakshra.in`, email addresses `@nakshra.in`, Render services and URLs (`nakshra.onrender.com`, `nakshra-backend`, `nakshra-gorse`, `nakshra-gorse-db`), the Vercel preview URL, and the keep-warm workflow.
- [x] **Supabase OTP email template:** uploaded 11 Dec (Ishavya logo, sender no-reply@ishavya.com).
- [ ] **Professional environments:** a staging Supabase project and staging backend, separate keys for each environment, and no local testing against production.
- [ ] **Render plan:** move the backend off the free plan (it sleeps when idle and has 512 MB, too little for Puppeteer PDFs).
- [ ] **"Frequently Bought Together" on product pages** (Gorse recommendations and the shopping events that feed it): it never worked in production, because the page called `localhost:5000`. It now goes through the normal API but is off (`FEATURE_RECOMMENDATIONS` in `apps/web/src/config/features.ts`). Before switching it on, check the `nakshra-gorse` service has data and returns sensible products.
- [ ] **Review-name filter:** the database function in `infra/db/2026-09-19_product_reviews.sql` blocks reviewer names containing "nakshra" or "aroham", but not "ishavya". Add "ishavya" in a new migration.
- [ ] **Admin login second step:** after the password, send an SMS code through Twilio Verify (the sign-up already uses it). Left out on 31 Dec so a Twilio problem can't lock every admin out; add it with a fallback (for example backup codes).

## From the UI migration (added 2026-12-10)
- **Support hours:** the contact page shows no hours. Add the real hours to `apps/web/src/config/support.ts` and the contact page once decided.
- **Support email** is still `director@nakshra.in`; switch to an Ishavya address when one exists (same file).
- **Contact form** saves topic and order ID inside the message text (the `contact_messages` table has only name, email, message). Add columns if the team wants to filter by topic.
- **Account page:** no "time of birth" field (the profile has date and place only); Pujas tab and wallet hidden for launch.
- **FAQ answers** were rewritten for launch (slot bookings, free shipping, 7-day returns). Review the wording.
- **Test data live in production:** products "Test Product" (₹1) and "vf" (₹2,122), and test astrologers (kunal, deewd, Dev) show next to Manish Dhiman and Priyanshu Astro. Hide or delete them before launch.
- **Astrologer ratings of 5.0** on every astrologer look like a database default, not real reviews.
- **Return policy wording:** the agency text says no returns or refunds on energised items; the site keeps the current 7-day return policy. Decide which is right.
- **Terms of service** still mention telephone and per-minute chat consultations.
- **Home reels and the process film** use placeholder videos; replace with Ishavya's own.
- **Product "A+" sections** (rich images below the product details) use the agency's stock photos.
- **"Energise in my name"** (name/gotra form in the agency product page) is not built: there is no backend for it.
- **Lint warnings** remain in the astrologer dashboard and onboarding (not part of this migration) and a few `set-state-in-effect` style warnings in checkout/shop hooks; behaviour is covered by tests.
- **Agency's tomorrow update:** when the revised pages arrive, apply them as view-only changes in `apps/web/src/pages/**`; the hooks stay as they are.

## Content and SEO (added 10 Dec)
- Better product and site images: current product photos are weak next to the agency's.
- Write good blog posts (original, useful, SEO-focused) to replace the placeholder articles.
- SEO pass across the site: page titles and descriptions, Open Graph tags, sitemap.xml, robots.txt, product and article structured data, and pre-rendering for crawlers.

## People and trust (added 11 Dec)
- **BEFORE LAUNCH: replace the stock photos.** The founders' photos (`apps/web/src/config/brandFacts.ts`) and the four home-page testimonials (`apps/web/src/features/home/testimonials.ts`, agency sample people with Unsplash faces) are placeholders, not real people. Swap in real photos/testimonials with consent, or set `VITE_FEATURE_SAMPLE_TESTIMONIALS=false` to show real reviews on the home page.
- Founders on the About page: add each founder's photo and a link to their public profile (LinkedIn etc.) in `apps/web/src/config/brandFacts.ts` (`photo`, `profileUrl`).
- Trust figures (home stats bar, About numbers) live in the same file; update them as they grow.
- Review photos: ask a few real customers for a photo and their consent, then set `product_reviews.photo_url` for their review (SQL editor). Customers can't upload one themselves; the city is filled in from their order automatically. Demo reviews added by the team can set `city` by hand.
- Remove the ₹1 "Test Product": it makes the home hero say "From ₹1".

## Cash on delivery
- **Built 11 Dec 2026** (docs/payments/cod-cancel-refund-plan.md): ₹29 fee, orders up to ₹5,000, cancel before pickup with automatic Razorpay refunds for prepaid.
- **Still to do (Shiprocket dashboard, owner):** switch on COD for the account/pickup location, switch on the COD WhatsApp/call confirmation add-on, add the bank account for COD remittance.
- Prepaid parcels returned by the courier are refunded by hand from the Razorpay dashboard (payment shows REFUND_PENDING).

## Astrologer pages (noted 11 Dec)
- The agency designed an **astrologer profile page** (`design/agency-v1/astrologer.html`) and a **Join as an astrologer page** (`join.html`). Neither is built: customers can't open a full astrologer profile, and "Join as an astrologer" still opens the old sign-up form. Build both from the agency design after launch.

## SEO (planned 11 Dec, after the domain switch)
Do the domain switch to Ishavya first (or set up 301 redirects from nakshra.in), so rankings aren't built on the old domain. About 2–3 days of work:
1. Pre-render pages at build so each product, blog post and main page has its own HTML (title, description, content). Today every URL serves the same HTML until JavaScript runs.
2. Unique title, description, canonical and share (OG) tags on every page.
3. Structured data: Product (price, stock, rating), Article, FAQ, Breadcrumb, Organization.
4. Sitemap generated from live products and posts (the current `public/sitemap.xml` is static and likely stale); robots.txt blocks /account, /checkout, /admin.
5. Speed: image sizes, WebP, lazy loading.
6. Google Search Console: owner verifies the domain, then submit the sitemap and fix reported issues.
Not covered by code: good content (blogs, product descriptions), backlinks, Google Business Profile. Rankings take 3–6 months.

**Not on Google yet (checked 11 Dec):** the site isn't blocking Google (robots.txt allows all, the page says index/follow). Likely causes: no Search Console / sitemap submitted, no links from other sites, the pages say "Ishavya" not "Nakshra", and www.nakshra.in has an expired SSL certificate.

## Domain DNS and account access (noted 11 Dec)
- **Move DNS back to Namecheap when the domain setup is done.** DNS is moved to Vercel (nameservers `ns1/ns2.vercel-dns.com`) only so Claude can set things up. Before switching back, copy every record from Vercel DNS into Namecheap's "Advanced DNS" (root A record, `www` CNAME, API subdomain, Zoho MX/SPF/DKIM, Google verification TXT). Then set Nameservers to "Namecheap BasicDNS". Check the site, API and email still work.
- **Why:** the intern logs into the owner's Vercel account with the shared ID and password, so anyone with that login can change DNS.
- **Safer access:** stop sharing the Vercel password. Give the intern GitHub access only (pushes create Vercel preview links automatically), or their own seat with the Developer role on the Pro plan. Change the Vercel password, turn on 2FA, and revoke Claude's Vercel token when it's no longer needed.

## After the domain switch (11 Dec)
- **Email on ishavya.com:** decide between Zoho Mail Lite (paid, keeps the existing mailbox and mail) or dropping nakshra.in from Zoho (deletes `support@nakshra.in` and its mail). Then: MX/SPF/DKIM/DMARC in Vercel DNS, mailboxes director@, support@, no-reply@, and switch senders (ZeptoMail domain for order mail, Supabase SMTP for login codes).
- **Product page speed** (Lighthouse 49): load the single product first instead of the whole catalogue; reserve gallery space to stop the layout jump.
- **Accessibility score 89:** check colour contrast and missing labels flagged by Lighthouse.
- **Remove nakshra.in from backend CORS** once the redirect has run for a few weeks.
- **Optional:** Vercel deploy hook from admin so new products get their pre-rendered page head immediately.
- **Zoho Mail Lite (upgraded 11 Dec for the move to ishavya.com): review around 11 Jan 2027.** Once mail on ishavya.com has worked for a month, remove nakshra.in from Zoho and downgrade back to the free plan if one domain is enough. Copy anything needed from `support@nakshra.in` first.
- Drop `public.backup_auth_passwords_2026_12_11` (old password hashes, RLS on, backed up 11 Dec before blanking) once login is confirmed fine for a week.
- **Sample astrologers (11 Dec):** the 5 test astrologer profiles now use sample names and Unsplash stock photos (`apps/web/public/brand/astrologers/`). Real customers can book them while they are live. Delete or hide them, and those photos, before launch and add the real astrologers.
- **Logo next to our emails in Gmail (optional):** cheap way: create a Google account for no-reply@ishavya.com (and support@) using "Use your existing email" and set the Ishavya logo as its photo. Official way: BIMI (stricter DMARC + a logo certificate, roughly $1,000-1,500/yr, usually needs a registered trademark). Revisit after the trademark is registered.
- **GoKwik (after COD launch):** replaces our checkout with theirs; their ML hides COD for risky buyers and cuts returned parcels, so our ₹29 fee / ₹5,000 limit rules can go.
- **Shiprocket KYC and COD payouts (11 Dec 2026):** KYC is done as an Individual (Priyanshu) and COD remittance goes to Priyanshu's personal bank account for now. Before launch, redo KYC as the company (GSTIN, company PAN) and switch the COD remittance bank account to the company account.
- **Live test of COD, cancel and refund (before launch, ~10 min, Claude watches logs/DB):** (1) ₹1 prepaid order → shows in Shiprocket as New (no courier) → cancel from Account page → Shiprocket order cancelled, Razorpay refund starts automatically. (2) COD order → shows in Shiprocket as COD → cancel. (3) Ship one real order with "Ship now" → AWB reaches our DB via webhook. Never run for real yet: Razorpay refund call, Shiprocket cancel from our backend, webhook AWB on a real order.
- **UptimeRobot (instead of a paid Render plan, decided 12 Dec 2026):** free HTTP monitor on `https://nakshra.onrender.com/api/health` every 5 minutes, keyword `"status":"ok"`, alerts to the founders' email. Keeps the free backend awake (no 30–50 s cold start on login/checkout) and tells us when it's down. Render's free plan gives 750 instance hours a month per workspace: one service awake all month uses ~744, so keep other free services (e.g. nakshra-gorse) suspended, or add them to the monitor only if hours allow.

## Astrologers (added 17 Dec 2026, plan in docs/astrologers/astrologer-improvements-plan.md)
- [ ] **Slot booking cancel and reschedule:** customers and astrologers can't cancel or move a booking today. Build both, with refund rules and emails.
- [ ] **WhatsApp booking notifications:** AiSensy, Interakt or Gupshup. Needs Meta business verification, approved templates and a dedicated number.
- [ ] **Automatic weekly payouts with RazorpayX** (payouts are by hand from the admin Payouts page for now).
- [ ] **Rules for astrologer fees:** minimum and maximum, and whether a fee change needs approval. Astrologers set fees freely for now.
- [ ] **CA review:** when Ishavya must deduct tax at source on astrologer payouts (0.1% e-commerce TDS, 5% without PAN) and charge GST on consultations and commissions.
- [ ] **Lawyer review of the Astrologer Partner Agreement** (`/astrologer-terms`) before launch.
- [ ] **If returns are added:** hold product commissions until the return window ends.
- [ ] **Topic filter on the consult page** once the agency designs it.
- [ ] **Chat contact masking:** also catch numbers written as words ("nine eight seven…").
- [ ] **Admin login:** the MPIN is only 4+ digits and is protected only by the general API rate limit. Add a stricter limit or lockout on `/api/admin/auth/login`.
- [ ] **"Our Services" section** (asked 31 Dec 2026): scope and page to be decided. Other 31 Dec items are in `docs/astrologers/issues-31-dec.md`.

- **Astrologer no-shows (added 17 Dec 2026):** a paid slot counts as earned once it ends, even if the astrologer never joined. Until slot cancel/refund exists, check no-shows by hand before each Monday payout.
- **Test earnings before launch (added 17 Dec 2026):** the 10 finished test bookings now show as earnings (₹2,100) for the test astrologers on Admin → Astrologer Payouts. They go when the test astrologers are deleted; don't pay them.
- **Listing rule (decided 31 Dec 2026, review later):** customers see an astrologer once they are approved, not blocked, have a bio of 150+ characters and at least one weekly slot. One slot a week is enough for now, and a fully booked astrologer stays listed. Revisit both (a minimum number of slots, and hiding astrologers with no open slot in the next two weeks).
- [ ] **Pause bookings:** astrologers can't save a week with zero slots (so they don't vanish by accident). Add a "Pause bookings" switch for holidays, with an end date, instead.
- [ ] **Per-minute chat and online status** are off (`FEATURE_PER_MINUTE`, `FEATURE_ONLINE_STATUS` in `apps/web/src/config/features.ts`). The code and the `price_per_min` / `is_online` columns stay; decide before turning either on.

## Agency v2 mobile pass (31 Dec 2026, docs/ui-migration/mobile-v2-plan.md)
- **Email templates** from the agency (`design/agency-v2/emails/`): parked. Restyle our login, order and booking emails with them later; "order shipped" and "booking reminder" are new emails and need backend work.
- **Account → Addresses** keeps our own layout; the agency's v2 card grid (`.ad-grid`) and modal are not applied.
- **Consult page** keeps our layout (decided 31 Dec); the agency's v2 consult sections (wallet and per-minute steps) are not used.
- **Blog authors (fixed 31 Dec 2026):** posts were linked to two blocked accounts (an old Manish Dhiman account and the sample astrologer Kavita Chatterjee). Moved to Acharya Manish Dhiman and Dr. Vandana (`infra/db/2026-12-31_blog_authors_live_astrologers.sql`). If an author is blocked or deleted again, their posts fall back to "Ishavya Editorial".
- **Local e2e runs** hit the backend's general rate limit after about two full suites; restart the local backend between runs.
