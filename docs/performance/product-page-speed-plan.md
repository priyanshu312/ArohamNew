# Product page speed plan

Status: **Approved 12 Dec 2026**

## Today (Lighthouse, mobile, /shop/pooja-bracelet-rudraksha)
Performance 49. First paint 3.8 s, main image (LCP) 8.0 s, layout shift 0.355 (bad; limit 0.1), 1.35 MB downloaded.

| Cause | Cost |
|---|---|
| The page downloads the **whole catalogue** (every product, every column including long descriptions) before it can show this one product | 253 KB, the main reason the image appears at 8 s |
| The page **jumps** when the product arrives: the image area has no reserved size | layout shift 0.355 |
| A 1600 px Unsplash banner further down loads straight away | 205 KB |
| Three Fraunces font files | 375 KB |
| Product images not sized for phones | ~177 KB extra |
| JavaScript for other pages loaded up front | ~183 KB unused |

## Changes
1. **Load this product first.** Fetch only the product in the URL (one row, by slug) and render it. Fetch the catalogue for related products and variants afterwards, with only the columns cards need (no descriptions or benefits). Cart, variants, wishlist and checkout keep working from the same data shapes.
2. **Reserve space.** Fixed aspect-ratio box and skeleton for the gallery and buy box, so nothing moves when data arrives.
3. **Lazy-load below-the-fold images**, including that banner, at a phone-sized width.
4. **Fonts:** load only the Fraunces weights the page actually uses; preload the one in the product title.
5. **Images:** `srcset`/`sizes` on product images so phones get smaller files.
6. **Split JavaScript** so the product page doesn't download code for checkout, account and consult up front.

Same treatment applies to the shop page where it uses the same pieces (items 2–5).

## Production details (added at sign-off)
- **React Query** for the single product and the catalogue, sharing one cache: no duplicate requests, cart and variants read the same data.
- **Self-hosted fonts** (same Fraunces/body fonts, served from ishavya.com instead of Google Fonts).
- **Bundle size check** in CI so the JavaScript size can't quietly grow back.

## Not changing
How the page looks, the agency CSS, prices, cart and checkout logic.

## Checks
Unit tests, e2e (product → cart → checkout), build; Lighthouse before/after on product, shop and home (mobile). Target: performance 75+, LCP under 3 s, layout shift under 0.1.

## Effort
About half a day. One PR, merged after checks pass.

## What was built (12 Dec 2026)
- **Root cause of the 253 KB catalogue:** one product ("vf") stored its photo as a base64 data URL inside `products.img` (310 KB of the payload). The admin form saved uploads that way. Fixed at the source: admin uploads now go to the public `product-images` Storage bucket and only the URL is saved (`admin/server/services/imageStorage.js`). The two existing data-URL photos were moved there (backup: `backup_product_images_2026_12_12`). Catalogue dropped to about 70 KB raw (~15 KB compressed).
- **Single-product query: not built.** With the catalogue that small, fetching one product first is still one round trip, so it would add a second data path for no measurable gain. Revisit if the catalogue grows past a few hundred products (or with pre-rendering, see SEO plan).
- Same-shape loading skeleton on the product page; main photo fetched first (`fetchpriority`), thumbnails lazy.
- Phone-sized Unsplash images via `srcset` on the product page sections.
- Fonts self-hosted (Fraunces full axes, Plus Jakarta Sans, Tiro Devanagari Hindi); agency Google Fonts link removed. Legacy fonts used by old screens still come from Google, non-blocking.
- Route-based code splitting: home, shop, product and cart in the first bundle, every other page lazy. Entry JS 158 KB → 87 KB compressed.
- Early connection to Supabase (`preconnect`).
- CI bundle budget: `pnpm --filter @ishavya/web size` (entry ≤ 105 KB, initial JS ≤ 260 KB compressed).
