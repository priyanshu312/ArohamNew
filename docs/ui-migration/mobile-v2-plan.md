# Agency v2 (mobile pass) → apps/web

Status: **built 31 Dec 2026 on `feat/agency-v2-mobile`, waiting for your phone check.** Approved 31 Dec 2026. Decisions: consult page keeps our current layout and only gets the phone styles; the home carousel moves on every 4.5 s; email templates are parked for later. Source: `../ui-softone-updated-for-mobile` (received 31 Dec 2026).

## What changed from v1 (checked by diffing against `design/agency-v1`)
- **New `css/mobile.css`** (336 lines, all inside `@media (max-width:640px)`): smaller type that scales with the screen, compact astrologer and product lists, filter pills that scroll in one line, card sets that swipe sideways, 16 px inputs so iPhones don't zoom, and rules that stop content pushing the page sideways.
- **New `css/blocks.css` + `js/blocks.js`**: sections shared by several pages (concerns picker, "journey" step lists, reviews strip, process film, reels), plus helpers `.only-m` / `.more-d` (show text only on phones / only on desktop).
- **`site.css`** (one change, desktop too): product cards. "Add to cart" sits under the name and price instead of covering the photo, and white-background photos blend into the tile (our request #3).
- **Page changes that need new markup, not only CSS:**
  - Home: on phones the two hero panels become a swipeable carousel with dots that moves on by itself every 4.5 s. Sections reordered to use the shared blocks.
  - Shop and astrologer list: a phone filter bar (search button, Filter button, category or topic chips), and "Sort by" moves into the filter sheet.
  - Consult: sections reordered around the shared blocks (trust, concerns, journey, reviews, film, reels).
  - About: a shorter intro on phones, a photo above the text, and swipeable team cards.
  - Account: an Addresses tab (we built ours already) and a tighter phone layout.
  - Checkout: a delivery date under the selected address (we already show real dates from Shiprocket).
  - Contact: fixes a broken media query in v1.
- **Unchanged or only a cache-busting `?v=2`:** product, login, cart, blog, article, policy pages, 404, and the future pages (wallet, call, puja, kits, join).
- **Email templates** (`emails/`): login code, order confirmed, order shipped, booking confirmed, booking reminder. Files only.

## What we don't take
- `js/site.js` and `js/data.js` (localStorage addresses and cart, mock data) and their placeholder `estimateDelivery`, which guesses dates from the PIN's first digit. Our hooks already do this for real.
- `.github/modernize/` in their folder: telemetry scripts from their tooling, not part of the design.
- Wallet, per-minute and "first 5 minutes free" text in the new blocks (`journey` sets `call` and `consult`). We rewrite it for slot booking, the same way we did in v1.

## Steps (branch `feat/agency-v2-mobile`, one commit per step)
1. **Snapshot:** copy the delivery to `design/agency-v2/` unchanged, without `.github/`. Note it in `design/README.md`.
2. **Styles:**
   - Update `src/styles/agency/site.css` to v2.
   - Add `blocks.css` and `mobile.css`, scoped under `.ish` by the existing `scopeCss` plugin.
   - Update the `<style>` copies in `src/styles/agency/pages/*.css` for home, shop, astrologers, consult, about, account, checkout and contact.
   - **Load-order catch:** the agency loads `mobile.css` last so it beats page styles. Our page CSS arrives later, with each lazily loaded page, so it would win instead. Fix: the plugin scopes `mobile.css` one level stronger (`.ish.ish`), so it wins whatever the load order. A unit test covers this.
3. **Shared pieces:**
   - `ProductCard`: move the button below the details.
   - Move `Reviews`, `ProcessFilm`, `Reels` and `ConcernPicker` from `pages/home/` to `components/site/`, so consult and about can reuse them.
   - New `Journey` component, with the step sets as data and the text rewritten for slots.
4. **Pages, one commit each** (consult keeps our layout, phone styles only): home (carousel: pauses when the visitor touches it, off when "reduce motion" is set, phones only), shop, consult and astrologer list, about, account, checkout, contact. Views only: hooks, routes and URLs stay as they are.
5. **Tests:**
   - Add a phone project to Playwright (390 px wide). It runs the smoke tests and a new check that each launch page has no sideways scroll at 360, 390 and 414 px.
   - The existing desktop e2e tests, Vitest, the typecheck, the build and the bundle-size check must all pass unchanged.
   - Update only the tests whose markup moved (the product card button).
6. **Review:** you check the Vercel preview on your phone. Merge into main after you sign off.

Emails are a separate, later PR (see the questions).

## Risks
- Desktop changes: only the product card. Everything else in `mobile.css` sits behind the 640 px media query.
- Pages that still use the old UI (wishlist, track order) and the astrologer dashboard aren't touched, because all the new CSS is scoped under `.ish`.

## Effort
About 1.5–2 days for steps 1–6.
