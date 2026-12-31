// Feature flags — temporarily hide finished-but-not-launching features.
//
// NOTHING IS DELETED. Every component, route, backend endpoint and translation
// file behind these flags is still in the codebase and still works; the flag
// only controls whether the entry point is rendered. Flip a flag back to `true`
// (and redeploy) to bring the feature back exactly as it was.
//
// A flag can also be forced on per-environment without a code change, via a
// Vite env var — handy for showing a hidden feature on staging only:
//   VITE_FEATURE_CHAT=true  VITE_FEATURE_KUNDLI=true  VITE_FEATURE_I18N=true

// Each flag must read `import.meta.env.VITE_...` as a literal member expression.
// Vite substitutes these at build time by matching that exact shape, so a
// dynamic lookup — `(import.meta as any)?.env?.[key]` — is never substituted and
// leaves `import.meta.env` as an empty object. That is what the first version of
// this file did, which meant the env override below silently did nothing and
// every flag always took its fallback. It went unnoticed only because the
// fallback happened to be the value we wanted.
function flag(value: unknown, fallback: boolean): boolean {
  if (value === undefined || value === null || value === "") return fallback;
  return String(value).toLowerCase() === "true";
}

/** AstroGuide AI chat widget (floating bubble on Home + all routes). */
export const FEATURE_CHAT = flag(import.meta.env.VITE_FEATURE_CHAT, false);

/** Free Kundli: the /kundli page, "Free Kundli" in the header and footer, and
 *  the home page band. Signed-in users, one report per account
 *  (docs/kundli/plan.md). On since 31 Dec 2026, on VedAstro's free tier
 *  (about 6 reports a minute; set VEDASTRO_API_KEY on Render for more). */
export const FEATURE_KUNDLI = flag(import.meta.env.VITE_FEATURE_KUNDLI, true);

/** Language translator dropdown (Nav + auth page). App stays in the default language. */
export const FEATURE_I18N = flag(import.meta.env.VITE_FEATURE_I18N, false);

/** Home: "From Earth to Sacred Artifact" — the 5-step craftsmanship section.
 *  On. Its photos are served from our own site now, not another shop's store. */
export const FEATURE_CRAFTSMANSHIP = flag(import.meta.env.VITE_FEATURE_CRAFTSMANSHIP, true);

/** Home: "What Our Community Says" — the plain horizontal strip of reviews.
 *  Off, because Customer Stories above now shows the same product_reviews rows
 *  in the swipe carousel, and two lists of identical reviews on one page is one
 *  too many. Both read the same data, so this is purely which layout wins. */
export const FEATURE_REVIEWS = flag(import.meta.env.VITE_FEATURE_REVIEWS, false);

/** Home: "Customer Stories" — the swipeable card carousel. On. It used to carry
 *  eight invented stories (names, cities, ratings, quotes, and running times for
 *  videos that never existed — the section has no video player in it at all).
 *  The swipe, the arrows and the dots are unchanged; the cards now come from
 *  real product_reviews rows, so the section shows nothing until a customer
 *  writes one. */
export const FEATURE_CUSTOMER_STORIES = flag(import.meta.env.VITE_FEATURE_CUSTOMER_STORIES, true);

/** Home: "Not just products. Sacred instruments."
 *  On. Its photos are served from our own site now, not another shop's store. */
export const FEATURE_WHY_ISHAVYA = flag(import.meta.env.VITE_FEATURE_WHY_ISHAVYA, true);

/** Product page: "Frequently Bought Together" and the shopping events that
 *  feed it (Gorse). Off: it has never worked in production (it called
 *  localhost), so turning it on is a launch decision, not a refactor. */
export const FEATURE_RECOMMENDATIONS = flag(import.meta.env.VITE_FEATURE_RECOMMENDATIONS, false);

/** Footer newsletter form. On: it only stores the email (POST /api/subscribers);
 *  nothing is sent to subscribers yet. */
export const FEATURE_NEWSLETTER = flag(import.meta.env.VITE_FEATURE_NEWSLETTER, true);

/** Consult: per-minute "chat now" with an online astrologer (no booked slot).
 *  Off: the launch books paid slots only. The code path is kept in
 *  features/consult/useConsultChat (startLiveChat); the card has no button
 *  for it yet. */
export const FEATURE_LIVE_CHAT = flag(import.meta.env.VITE_FEATURE_LIVE_CHAT, false);

/** Pujas: "Book a Puja" in the header and footer, and the home page puja
 *  section. Off: no puja service at the first launch. */
export const FEATURE_PUJA = flag(import.meta.env.VITE_FEATURE_PUJA, false);

/** Remedy kits: footer link and the home page kits section. Off for launch. */
export const FEATURE_KITS = flag(import.meta.env.VITE_FEATURE_KITS, false);

/** Wallet and recharge (header pill, footer link). Off: slots are paid at
 *  booking, so there's no wallet at launch. */
export const FEATURE_WALLET = flag(import.meta.env.VITE_FEATURE_WALLET, false);

/** The slide-in cart drawer. Off: the full /cart page replaced it, and the
 *  header cart icon opens /cart. The drawer stays in the code. */
export const FEATURE_CART_DRAWER = flag(import.meta.env.VITE_FEATURE_CART_DRAWER, false);

/** Checkout: "Cash on delivery" (₹29 fee, orders up to ₹5,000; see
 *  docs/payments/cod-cancel-refund-plan.md). ON since 11 Dec 2026. Turning it
 *  off only hides the option; the backend keeps accepting COD orders. */
export const FEATURE_COD = flag(import.meta.env.VITE_FEATURE_COD, true);

/** Home "What our customers say": the agency's SAMPLE testimonials with
 *  stock photos (features/home/testimonials.ts). Not real customers: replace
 *  before launch, or turn off to show real reviews. */
export const FEATURE_SAMPLE_TESTIMONIALS = flag(import.meta.env.VITE_FEATURE_SAMPLE_TESTIMONIALS, true);

/** About page: the agency's rating badge on the hero photo ("4.8★ from 1.2
 *  lakh+ reviews"). Off: a placeholder, not our rating. */
export const FEATURE_ABOUT_STATS = flag(import.meta.env.VITE_FEATURE_ABOUT_STATS, false);


/** Home: the trust bar under the hero. Figures confirmed by the founders
 *  (see TRUST_FIGURES in pages/home/Hero.tsx). */
export const FEATURE_HOME_STATS = flag(import.meta.env.VITE_FEATURE_HOME_STATS, true);

/** The checkout's "Birth details" section (for the free chart check). Off:
 *  nothing stores these yet, so asking for them would promise a check we
 *  can't act on. */
export const FEATURE_CHECKOUT_BIRTH_DETAILS = flag(import.meta.env.VITE_FEATURE_CHECKOUT_BIRTH_DETAILS, false);

/** Astrologer dashboard: the "Withdraw payout" button. Off: payouts are sent
 *  by hand every Monday; there's no self-service withdrawal yet. */
export const FEATURE_ASTRO_WITHDRAW = flag(import.meta.env.VITE_FEATURE_ASTRO_WITHDRAW, false);

/** Astrologer dashboard: the "Ratings & Reviews" tab. Off: customers can't
 *  review astrologers yet, so the tab would always be empty. */
export const FEATURE_ASTRO_REVIEWS = flag(import.meta.env.VITE_FEATURE_ASTRO_REVIEWS, false);

/** Astrologer dashboard: the old "Complete Astrologer Profile" pop-up. Off:
 *  the sign-up wizard collects the profile and the Profile tab edits it (with
 *  review); the pop-up could only edit the bio and filled gaps with
 *  placeholder text. */
export const FEATURE_ASTRO_PROFILE_MODAL = flag(import.meta.env.VITE_FEATURE_ASTRO_PROFILE_MODAL, false);

/** Chat: voice typing (mic button) for customers and astrologers, using the
 *  browser's own speech recognition. Free; hidden where the browser lacks it. */
export const FEATURE_VOICE_TYPING = flag(import.meta.env.VITE_FEATURE_VOICE_TYPING, true);

/** Per-minute pricing (the astrologer's "₹/min" rate in sign-up, the
 *  dashboard and admin). Off: customers book paid 30-minute slots only. The
 *  price_per_min column and its code stay. */
export const FEATURE_PER_MINUTE = flag(import.meta.env.VITE_FEATURE_PER_MINUTE, false);

/** Online / offline status: the astrologer's "Chat: online" switch, the green
 *  dots and "Online now" labels, "Astrologers online" on home, and sorting
 *  online astrologers first. Off: with booked slots only, an online badge
 *  promises an instant chat that doesn't exist. is_online stays in the DB. */
export const FEATURE_ONLINE_STATUS = flag(import.meta.env.VITE_FEATURE_ONLINE_STATUS, false);
