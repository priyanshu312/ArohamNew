# Open items outside the UI migration

## Before launch
- [ ] **Shiprocket API user:** production logs in as Jatin's API user (`agarwaljatin391@gmail.com`). Create an API user with your own email (Shiprocket → Settings → Additional Settings → API Users → Add New API User), put its email and password in Render (`SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`), then set Jatin's user to Inactive.
- [ ] **Shiprocket login block:** the API user was blocked on 10 Dec after failed logins (a truncated password in the local `.env`). Password reset and user reactivated; still blocked at 11:15 UTC. Check it logs in again before launch.
- [ ] **Cancelling a paid order** marks it cancelled in our database only: the Shiprocket shipment isn't cancelled and the money isn't refunded (payment just shows `REFUND_PENDING`). Decided (10 Dec): automatic. Agreed plan, parked: cancel the Shiprocket shipment first (stop if it's already with the courier or Shiprocket is unreachable), then cancel + restock, then full Razorpay refund (`REFUND_INITIATED` → `REFUNDED` via webhook; on failure keep `REFUND_PENDING` and log). Store Shiprocket's order id (new column). Also fix the Shiprocket-webhook cancel using `release_stock` instead of `restock_sold` on paid orders.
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
- [ ] **Supabase OTP email template:** paste the updated `infra/email/supabase-otp-template.html` into the Supabase dashboard (done once branch 1 is merged).
- [ ] **Professional environments:** a staging Supabase project and staging backend, separate keys for each environment, and no local testing against production.
- [ ] **Render plan:** move the backend off the free plan (it sleeps when idle and has 512 MB, too little for Puppeteer PDFs).
- [ ] **"Frequently Bought Together" on product pages** (Gorse recommendations and the shopping events that feed it): it never worked in production, because the page called `localhost:5000`. It now goes through the normal API but is off (`FEATURE_RECOMMENDATIONS` in `apps/web/src/config/features.ts`). Before switching it on, check the `nakshra-gorse` service has data and returns sensible products.
- [ ] **Review-name filter:** the database function in `infra/db/2026-09-19_product_reviews.sql` blocks reviewer names containing "nakshra" or "aroham", but not "ishavya". Add "ishavya" in a new migration.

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

## Cash on delivery (hidden 11 Dec)
- COD is switched off (`FEATURE_COD`) because the backend never handled it: the order was saved unpaid (PENDING), never sent to Shiprocket, and the stale-order sweep cancelled it after an hour while the customer saw "Order placed".
- To build it: backend reads `paymentMode: "COD"` on order creation → saves the order CONFIRMED with `payment_method = 'COD'` (no Razorpay order), keeps it out of the abandoned-order sweep, sends it to Shiprocket as COD (courier collects cash; Shiprocket remits). Then turn `FEATURE_COD` on. Write the plan first; add tests for each step.
