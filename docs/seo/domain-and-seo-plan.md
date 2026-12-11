# ishavya.com: domain switch and SEO plan

Status: **Approved 11 Dec. Phases 1–3 done (PRs #24, #25, #26), except email (see below).**

## Current state (checked 11 Dec)
- ishavya.com and ishavya.store: nameservers are set to Vercel at the registry. They aren't added to Vercel yet, so they serve nothing.
- nakshra.in: DNS is outside Vercel (registrar), pointed at the Vercel project `aroham-new-web-hdkx`. www.nakshra.in has an expired certificate.
- Backend: https://nakshra.onrender.com (Render). Razorpay and Shiprocket webhooks point there.
- Outgoing email is sent from `director@nakshra.in` (Zoho, verified sender).
- Product photo URLs in the database point at `https://nakshra.in/images/products/...`.
- Access: Vercel token (team nakshra-learning) and Google service account `ishavya-service-account@ishavya.iam.gserviceaccount.com`, both in git-ignored files.

## Phase 1: domain switch (about half a day)
1. Add `ishavya.com` and `www.ishavya.com` to the Vercel project. `ishavya.com` is the main address; `www` redirects to it permanently. Vercel issues SSL automatically.
2. `ishavya.store` and `www.ishavya.store` redirect permanently to `https://ishavya.com` (same path).
3. `nakshra.in` and `www.nakshra.in` redirect permanently to `https://ishavya.com` (same path), so old links, shared product links and photo URLs keep working. This also ends the expired-certificate error once `www.nakshra.in` points at Vercel correctly. Its DNS is at its registrar: if a record there needs changing, I'll tell you exactly which.
4. Code: replace `nakshra.in` with `ishavya.com` in the canonical and share tags, robots.txt, sitemap generator, the OTP email template link, and the CSV-import examples in admin.
5. Backend CORS: allow `https://ishavya.com` and `https://www.ishavya.com` (keep the nakshra.in entries until redirects are confirmed). This is a Render env/code change, deployed through a PR.
6. Supabase Auth: add `https://ishavya.com` as the Site URL and allowed redirect URL (via the database connection or you, if the dashboard is needed).
7. Product photo URLs in the database: rewrite `https://nakshra.in/images/` to `https://ishavya.com/images/` with one SQL update, so photos load without a redirect hop. Backup of the old values first.
8. Check: home, shop, product, login (OTP), add to cart, checkout up to Razorpay, admin, astrologer dashboard on ishavya.com; old nakshra.in links redirect correctly.

**Not changing now:** backend URL stays `nakshra.onrender.com` (webhooks keep working); email stays `director@nakshra.in` until you set up email on ishavya.com; package names and internal "nakshra" names.

## Phase 2: Google Search Console (about 1 hour, after Phase 1)
1. Verify `https://ishavya.com/` with the Site Verification API (file method: a small file in `apps/web/public`, deployed via PR).
2. Add the site to Search Console, add priyanshubansal720@gmail.com as owner, submit the sitemap.
3. You click "Request indexing" on the home page once (no API exists for that).

## Phase 3: technical SEO (about 2–3 days)
1. Pre-render pages at build so each URL has its own HTML: home, shop, every product, blog list and every post, consult, about, policies, FAQ, contact.
2. Unique title, description, canonical and share tags per page. Product and blog descriptions come from the database / post data, so new descriptions flow in automatically on the next deploy.
3. Structured data: Product (price, stock, rating), Article, FAQ, Breadcrumb, Organization.
4. Sitemap generated from live products and posts; robots.txt blocks /account, /checkout, /cart, /admin, /astrologer, /auth.
5. Speed: image sizes, WebP, lazy loading, preloading the hero image.
6. Baseline Lighthouse and PageSpeed scores recorded before starting; compared after.
7. Tests, then PR and merge as usual.

## Measuring
Search Console (indexing, impressions, clicks, position), PageSpeed/Lighthouse (SEO 100, performance 90+), Rich Results Test (all product and article pages pass).

## Results (11 Dec)
- ishavya.com is live; www.ishavya.com, ishavya.store, www.ishavya.store, nakshra.in and www.nakshra.in all 308-redirect to it (same path). www.nakshra.in has a valid certificate again.
- Database photo URLs moved to ishavya.com (backup: `backup_photo_urls_2026_12_11`).
- Search Console: domain property `sc-domain:ishavya.com` verified by DNS TXT; owner priyanshubansal720@gmail.com; sitemap submitted (151 URLs).
- Lighthouse (mobile), before → after:

| Page | Performance | SEO | LCP |
|---|---|---|---|
| Home | 64 → 72 | 100 → 100 | 10.5 s → 4.4 s |
| Shop | 62 → 78 | 92 → 100 | 6.8 s → 4.0 s |
| Product | — → 49 | — → 100 | 8.0 s (layout shift 0.36) |

## Open
- **Email:** Zoho free plan allows one domain, and the only mailbox is `support@nakshra.in` (alias `director@nakshra.in`, ~23 MB of mail). Moving it needs a decision (see later.md).
- **Product page speed:** it waits for the whole catalogue (~250 KB) before showing anything, then the layout jumps. Fix: load the one product first and reserve the gallery space.
- **New products:** pre-rendered pages are made at build time. A product added in admin gets its own page head on the next deploy (the page still works before that, and Google still sees the right data after running the JavaScript). Optional: a Vercel deploy hook triggered from admin.
- You click "Request indexing" for https://ishavya.com/ once in Search Console (URL Inspection).
