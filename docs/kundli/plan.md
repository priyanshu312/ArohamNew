# Free Kundli PDF: plan to turn it on

Status: live for customers since 31 Dec 2026 (`FEATURE_KUNDLI` on by default, `/kundli` in the sitemap), on VedAstro's free tier (no `VEDASTRO_API_KEY` yet). `kundli_reports` has been created in Supabase (RLS on, no anon/authenticated access).

## Chart data providers (changed 31 Dec 2026)

`api.vedastro.org` no longer exists (DNS NXDOMAIN), so the old route could never have worked in production. Now:
- **Place → coordinates:** Photon (photon.komoot.io, OpenStreetMap). Free, no key; fair use. VedAstro dropped its place lookup.
- **Chart:** VedAstro at `vedastro.zaishi.net/api`, with `Location/lat,lon/.../Ayanamsa/LAHIRI`. 3 calls per report (AllPlanetData, AllHouseData, PanchangaTable) instead of 12. Uranus, Neptune and Pluto are no longer offered and are dropped.
- **Rate limit:** free tier 20 calls a minute (about 6 reports a minute). `VEDASTRO_API_KEY` (vedastro.org/Account.html, $1/month) raises it to 300.
- Moon nakshatra and pada come from the Moon's longitude, because VedAstro's spellings ("Revathi", "Chitta") don't match the lookup table.
- Two house fields were renamed (`LordOfHouse`, `HouseConstellationLord`); `pdfService.js` reads both names.

Verified locally against the real services: a signed-in customer made a report through the page in 4.8 s (2.7 s on the server), a second request got 409, an unknown place got 400 without using the report up.

## What was built (differs from the steps below where noted)

- **One Kundli per account, ever** (decided 31 Dec 2026). Table `kundli_reports` (one row per account: `pending` while it's made, `done` once the PDF has been sent; no birth details). A failed report, or a browser that leaves before the PDF arrives, drops the claim so the person can try again. A `pending` claim left by a crash is taken over after 10 minutes. To give someone another report, delete their row. This replaces the "5 per hour per account" limit in 1.7.
- `GET /api/kundli/status` tells the page whether the account has already had its report, so it shows "You've made your free Kundli" instead of the form.
- Backend split: `services/kundli/chartData.js` (VedAstro), `renderQueue.js` (one Chrome at a time, 3 waiting), `reports.js` (the one-per-account claim); `routes/kundli.js` just wires them. The 25 MB body parser for `/api/kundli` is gone.
- Frontend: `apiBlob` added to `@ishavya/shared-api` (same token and errors as `api`, returns a Blob). The page keeps the PDF for the visit so "Download again" works.
- The privacy policy names VedAstro as the chart provider.
- SEO: `KUNDLI_PAGE` in `seo/meta.ts`, kept out of `STATIC_PAGES` (which writes the sitemap) until the flag is on by default.

## Where it stands

- **Backend works.** `POST /api/kundli/generate` (`backend/routes/kundli.js`) takes name, gender, date (DD/MM/YYYY), time (HH:MM) and place. It gets the chart data from the free VedAstro API (about 12 calls), renders `backend/services/kundli/renderer/kundli_report.ejs` with headless Chrome and returns the PDF. Date and time checks, Chrome launch flags for Render and a limit of 10 requests per 10 minutes per IP are already in place.
- **Frontend has no way in.** The redesign removed the old header (commit `a392761`). Nothing imports `KundliModal.tsx`, and nothing reads `FEATURE_KUNDLI`. The modal also called `VITE_API_BASE_URL`, which the app doesn't set, so in production it would have called `http://localhost:5000`.
- **Server:** we stay on Render's 512 MB plan. That decides step 1.3.

## Problems found that must be fixed before launch

1. **The PDF carries another brand.** The cover says "A S T R O L O G Y  B O T" and "WWW.ASTROLOGYBOT.COM", and every page footer says "Astrology Bot — Your trusted astrology partner · www.astrologybot.com · contact@astrologybot.com" (about 12 places in the template).
2. **A wrong place gives a wrong chart without saying so.** If VedAstro can't find the place, the route quietly uses Delhi's coordinates. If the VedAstro calls fail, it still builds a PDF with empty tables.
3. **Two reports at once can crash the whole backend.** Each report starts its own Chrome. On 512 MB, two at the same time can run out of memory and restart the server, which also takes down shop, checkout and chat.
4. **A memory leak and stored birth data.** Every request saves a profile into `global.kundaliProfiles`, keyed by the person's name, and nothing ever clears it. Only the AI chat and recommendations read it, and both are off.
5. **Birth details in the logs.** The route logs name, place, date and time for every request.
6. **VedAstro calls have no timeout.** If VedAstro hangs, the request hangs too.

## Step 0: checks before coding (about 15 minutes)

- Send one real request to the production backend and confirm it returns a PDF. From this machine VedAstro didn't answer (the connection failed), so I couldn't check it here.
- Read VedAstro's current terms: is the free API still keyless, what is its rate limit, and does it allow commercial use? If it now needs a key or a paid plan, stop and decide before going on.

## Step 1: backend (`backend/routes/kundli.js`, `backend/services/kundli/pdfService.js`, the template)

1.1 **Rebrand the PDF.** Change cover and footers to Ishavya, `ishavya.com` and `support@ishavya.com`. Keep the existing sun logo mark (no image needed).

1.2 **Fail clearly instead of guessing:**
- Place not found → 400 "We couldn't find that place. Try the nearest city, e.g. 'Varanasi, India'." No Delhi fallback.
- Planet or house data missing → 502 "The chart service is busy. Please try again in a minute." No half-empty PDF.
- A 15-second timeout on each VedAstro call (`AbortSignal.timeout`).

1.3 **One report at a time.** Add a small in-process queue in `pdfService.js`: one Chrome render runs, up to 3 wait in line, and the next one gets 503 with `Retry-After: 30`. This keeps the 512 MB server alive under a rush. A queued request waits about 20 seconds per report ahead of it.

1.4 **Stop keeping birth data.** Remove the `global.kundaliProfiles` write from the route. The two readers already handle "no profile", so nothing breaks. When the AI chat or recommendations come back, they can save it properly, with consent.

1.5 **Logs.** Log only "kundli generated in Xs" or the error. No name, place, date or time.

1.6 **Hide the empty insight pages.** Three pages (Ascendant Profile, Yogas, Gemstones) say "Generating deep insights… Please check back later." That never happens, because nothing fills them. Wrap each page in `if (aiInsights)` so it doesn't print. That's about 6 lines. Writing real content for those pages is **parked** (see Later). The other pages (charts, planets, dashas, Ashtakvarga, KP, Avakhada, Panchang) are calculated and stay.

1.7 **Sign-in required.** Put `requireAuth` (`backend/middleware/auth.js`) in front of the route, so a call without a valid token gets 401. Add a second limiter keyed by `req.user.id`: 5 reports per hour per account, on top of the existing 10 per 10 minutes per IP. That stops one account from filling the queue. Log the user id with the timing (not the birth details) so we can count use.

1.8 **Tests** (`backend/tests/kundli.test.js`, same style as the other `node --test` files, with VedAstro and Chrome mocked):
- bad date, bad time, future date, missing field → 400
- place not found → 400; VedAstro down → 502
- queue full → 503 with `Retry-After`
- no token → 401
- happy path → `application/pdf`, and `global.kundaliProfiles` is not touched

## Step 2: frontend (`apps/web`)

2.1 **`src/features/kundli/api.ts`:** `generateKundli(details): Promise<Blob>`. It can't use the shared `api()` helper, because that helper reads every response as JSON. It uses `fetch` with `API_BASE` from `@ishavya/shared-api` (allowed in a feature's `api.ts`), sends the signed-in user's token the same way `api()` does, and has a 90-second timeout. It turns errors into plain messages: the server's own text for 400, "Too many requests, try again in a few minutes" for 429, "Lots of people are making charts right now, try again in a minute" for 503, "Please sign in again" for 401 (it also calls `openAuth()`), and a generic retry message for anything else.

2.2 **`src/features/kundli/useKundliForm.ts`:** form state, the same checks as the backend (real date, from 1900 up to today, 24-hour time, place filled in), submit, the download through a blob URL, and progress text while it waits (it takes about 15 to 25 seconds).

2.3 **`src/pages/KundliPage.tsx` at `/kundli`:** a full page, not a modal, so it can be linked, shared and found by search. It uses `PageHero` and a new `src/styles/agency/pages/kundli.css` in the same style as `contact.css`. Anyone can open the page (so search engines can index it), but the form shows only to signed-in users. Signed-out visitors see the intro, the "what's in your report" list and a **"Sign in to get your free Kundli"** button that calls `openAuth()`. Sign-in opens a separate `/auth` page and returns to `/kundli` afterwards, which is why the form isn't shown before sign-in: anything typed would be lost on the way. Signed-in users see the form, with the name filled in from their account. Fields: name, gender, date of birth, time of birth, place of birth. Below the form go a short "what's in your report" list (no page count promised) and a "Talk to an astrologer about your chart" link to `/consult`, so the free report leads to the paid service. It must work on phones too (the mobile pass is on this branch).

2.4 **Entry points, all behind `FEATURE_KUNDLI`:**
- `SiteHeader.tsx`: "Free Kundli" nav link (desktop and mobile menu)
- `SiteFooter.tsx`: link in the services column
- `AppRouter.tsx`: lazy `/kundli` route; when the flag is off the URL shows the 404 page
- **Home page card:** a new `src/pages/home/KundliBand.tsx`, placed in `HomePage.tsx` right after the "What's on your mind" concern picker and before "Astrologers online". It's a short band: heading ("Your free Kundli, in under a minute"), one line of what's in it, a "Make my Kundli →" button to `/kundli`, and a drawn chart square on the side (inline SVG, no photo). Styles go in `styles/agency/pages/index.css`, using the existing section and button classes so it matches the agency design. On phones it stacks into one column. The agency design has no such section, so I'll show you a screenshot before the PR.

2.5 **SEO:** add `/kundli` to `src/seo/meta.ts` and `public/sitemap.xml`, but only once the flag is on by default.

2.6 **Clean-up:** delete `src/components/product/KundliModal.tsx` and remove it from the lint override in `.oxlintrc.json`.

2.7 **Tests:**
- unit (`features/kundli/kundli.test.ts`): date and time checks, error message mapping
- view (`pages/kundli.view.test.tsx`): signed out shows the sign-in button and no form; signed in shows the form; an error shows; the button is disabled while loading
- home view test: the band shows when `FEATURE_KUNDLI` is on and is hidden when it's off
- e2e (`e2e/kundli.spec.ts`, signed-in setup from `auth.setup.ts`): with the backend mocked, filling the form downloads a PDF

## Step 3: launch

1. Ship with `FEATURE_KUNDLI` still off by default. Set `VITE_FEATURE_KUNDLI=true` on the Vercel preview only and test there against the real backend: 3 or 4 real births, one unknown place, two reports at the same time.
2. Watch Render memory while two reports run at once (Render dashboard metrics).
3. Flip the default in `features.ts` to `true`, add the sitemap entry and redeploy.
4. Add VedAstro to the privacy policy's list of service providers ("birth details are sent to our chart calculation provider and not stored"). That's one line in `PrivacyPolicyPage.tsx`.

## Later (parked)

- **Real text for the three insight pages** (ascendant, yogas, gemstones), either written rules or an LLM. They are hidden until then (1.6).
- More memory (2 GB) if traffic grows or the 503 "busy" message shows up often.
- Saving the chart to the user's account (needs consent and a table), and filling date, time and place from the profile. The `users` table already has `dob`, `tob` and `pob_*` columns.
- Kundli matching (Gun Milan).
- `AstroChatWidget.tsx` has the same wrong `VITE_API_BASE_URL` bug. That matters only when the chat comes back.

## Decisions (31 Dec 2026)

1. Home page card: **yes** (2.4).
2. Sign-in: **required for now** (1.7, 2.3).
3. Empty insight pages: **hidden** until real text exists (1.6).
4. Server: **stays on 512 MB** (1.3).

## Still open

- **Branch:** this work touches `SiteHeader`, `HomePage` and the agency CSS, which the uncommitted mobile pass on `feat/agency-v2-mobile` also changes. Either merge the mobile pass first and branch `feat/kundli` from `main`, or branch from the mobile pass and merge after it.

## Size

About one PR: roughly 150 lines changed in the backend and 300 to 400 lines added in the frontend, plus tests. One working day, including testing on the preview.
