# Branch 3, phase 1: agency foundation, header, footer, cards

Status: **proposal, waiting for sign-off.** Branch `feat/agency-ui`, not merged until the launch pages are all swapped (see `agency-integration-readiness.md`).

## Why this first
You said the header, footer and shared styles won't change in tomorrow's update. The checkout, consult and product pages may, so their views wait for the new files. (The checkout design also has sections we don't have, a birth-details "free chart check" and a wallet option, and is missing the coupon field we asked for.)

## Steps
1. **Assets:** copy `css/site.css` and `images/*.svg` from `ui-softone` into `apps/web/src/styles/agency/` and `apps/web/public/brand/`, unchanged. Add their three Google Fonts to `index.html`.
2. **Scoping:** a PostCSS step rewrites every `site.css` selector to sit under `.ish` (`body` → `.ish`, `*` → `.ish *`, `.btn` → `.ish .btn`). Pages that keep the current design, the astrologer dashboard and admin are untouched. A unit test checks the rewrite.
3. **Shared components:** React, props only, translated from their markup and `site.js`:
   - `AnnounceBar`
   - `SiteHeader`, with scroll border, burger menu and counts from `useCart`/`useWishlist`
   - `SiteFooter`, `Toast` (driven by the existing cart toast), `Modal`
   - `useReveal` (reveal on scroll), `SearchOverlay` (search on top of `useProducts`)
   - `ProductCard` and `AstroCard`
4. **Layout:** `MainLayout` uses the new header and footer inside `.ish`. Each page body is still the current one until its view is swapped.
5. **Static pages:** about, privacy, terms, refund, shipping, disclaimer and 404 are text-only, so they're swapped now.
6. **Home page:** built from `index.html`, with real products and astrologers, plus dummy content where we have none.
7. **Tests:** update the end-to-end tests where the header changed (cart and account buttons), and add one test per new component.

## Header content (please confirm)
| Agency header | At launch |
|---|---|
| "First 5 minutes free on your first call" | **Needs new text** (no calls at launch). Suggestion: "Book a 30-minute consultation with a verified astrologer". |
| "Lab-certified gemstones", "Free shipping above ₹999" | Keep, if true. Is free shipping above ₹999 your actual rule? |
| English / हिंदी toggle | Hidden (languages are off at launch) |
| Consult, Sacred Shop, Blog | Keep → `/consult`, `/shop`, `/blog` |
| Book a Puja | Hidden (no pujas) |
| Wallet "₹0 · Recharge" | Hidden (no wallet) |
| Favourites, Account, Cart icons | → `/wishlist`, `/profile`, cart (drawer until the `/cart` page is built) |

## Effort
About 1–1.5 days.
