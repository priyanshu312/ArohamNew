# Agency UI: integration readiness (branch 3 prep)

Reviewed: `ui-softone` as of 9 Dec (read-only; not copied or edited). Status: **proposal, waiting for sign-off.**

## How their code is built
- 33 static HTML pages, one shared `css/site.css` (876 lines, CSS variables + ~190 classes), Google Fonts (Fraunces, Plus Jakarta Sans, Tiro Devanagari Hindi).
- `js/site.js` holds shared behaviour: header scroll and burger menu, reveal-on-scroll, toast, modal, site search, cart, favourites, wallet, user. All of it uses localStorage and fake data from `js/data.js`; none of it comes over.
- **The main pages are drawn by JavaScript, not written in HTML.** Shop (grid, filters, tiles), product (whole buy box, tabs, A+ content, PIN result), cart and the checkout summary are empty `<div id="…">` boxes that their scripts fill from template strings. Product and astrologer cards are template strings in `site.js`. For these pages the JSX comes from those templates, not the HTML.

## Their data compared with ours
| Their field | Ours | Plan |
|---|---|---|
| Product `planet` (shop "Planet" filter) | none | Hide the filter, or add a `planet` column later |
| Product `for` (concerns) | `purpose` | Use `purpose` |
| `tag`, `mrp`, `sub`, `about` | `badges`, `original`, `subtitle`, `description` | Direct mapping |
| Their categories (rudraksha, gemstones, yantras, malas, kits, puja) | Ours (Yantra, Pendant, Ring, Gemstone, Rudraksha, Mala, Bracelet, Vastu, Idols, Potli) | Use ours, laid out in their design |
| A+ content per category (`aplus.js`, Unsplash photos) | none | Keep their per-category text, but with our own photos; otherwise skip for launch |
| Product options "setting", "energise for" | our variants (size/metal) | Use our variants picker in their style |
| Astrologer `reviews`, `city`, `gender`, `concerns`, `mins` | `consultations`, `specialties`, `languages`, `experience` | Show what we have; hide the rest |
| Astrologer price per minute, online/busy/offline, "Call now" | fee per 30-min slot, "Book slot" | Already in the list we sent the agency |
| Checkout `pob`, `gotra` fields | puja-only | Drop (no pujas at launch) |
| All images | Unsplash hotlinks | Our product and astrologer images from the database |

## Integration plan
1. **Styles, kept to their pages:** bring in `site.css` once, with every rule scoped under a `.ish` wrapper (a build step does this; the file itself stays as they wrote it). Reason: their global rules (`body`, `h1–h4`, `a`, `img {display:block}`) would otherwise restyle the pages that keep the current UI (wishlist, FAQ, track order) and the astrologer dashboard. Fonts go in `index.html`.
2. **Shared pieces first (unlikely to change in tomorrow's update):**
   - announcement bar, header, footer
   - toast (on top of the existing cart toast state), modal, reveal-on-scroll hook, search overlay
   - product card and astrologer card

   All of these are props-only React components.
3. **Then page by page**, each one a view that takes its existing hook's output:

| Agency page | Route | Hook (exists) |
|---|---|---|
| index.html | `/` | `useProducts` / `useConsult` for featured items |
| shop.html, store.html | `/shop` | `useShop` |
| product.html | `/shop/:slug` | `useProductDetail`, `useDeliveryCheck` |
| cart.html (new full page) | `/cart` | `useCart` |
| checkout.html (one page) | `/checkout` | `useAddresses`, `usePlaceOrder`, `useDeliveryEstimates` |
| login.html | `/auth` | `useEmailOtpLogin` |
| account.html | `/profile` | `useProfile`, `useMyOrders`, `useAddresses` |
| consult.html, astrologers.html, astrologer.html | `/consult` | `useConsult`, `useSlotBooking` |
| chat.html (we adapt it for slots) | chat modal | `useConsultChat` |
| contact, about, privacy, terms, refund, shipping, disclaimer, 404, blog, article | same routes | static / `useContactForm` |
| call, wallet, puja, pujas, kits, join | — | not at launch (moved to `_future`) |

4. **Two flow changes the hooks need** (the views need them; nothing else changes):
   - **Checkout:** from 3 steps to 1 page. The address, delivery and payment hooks stay the same; a new `/checkout` route places them on one page. The old step URLs redirect to it.
   - **Cart:** a full page at `/cart` as well as the drawer.
5. **Tests:** the 14 end-to-end tests find things by role and visible text, so they survive a restyle wherever the wording stays. I update a test only where the agency changed the words, and add tests for the one-page checkout and the cart page.
6. **Going live:** branch 3 isn't merged until every launch page is swapped and tested. Each page goes in as its own commit, so any one can be reverted.

## What I can do before tomorrow's files arrive (needs your OK)
- Steps 1 and 2 (styles and shared pieces) on branch `feat/agency-ui`, not merged. If tomorrow's update changes the header or footer, re-doing them is about an hour.
- The `/cart` page route and the one-page `/checkout` route, still in the old styling, with tests, so tomorrow's work is views only.

## Questions for you
1. **Shop "Planet" filter:** hide it for launch, or add a planet to each product? Adding needs your data for each product.
2. **A+ content** (image-led sections under the buy box): include it at launch with our photos, or skip it?
3. **Astrologer details we don't have** (review count, city): hide them, or add them to the astrologer profile?
