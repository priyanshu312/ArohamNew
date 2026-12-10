# Implementation plan: rename and restructure (branches 1 and 2)

Status: **APPROVED 2026-12-10.** In progress.
Branch 3 (the UI swap) gets its own plan once the agency's updated design arrives.

## Ground rules (all branches)
- Branches run one after another. Each starts from `main` after the previous one is merged, and is merged only after you test it and sign off. That way `main` always has a working version to go back to.
- Every commit leaves the app working: typecheck, build and tests pass.
- Out of scope, so not touched beyond renames: astrologer dashboard, admin portal, astrologer onboarding wizard, mobile app, Kundli, AI chat, language switcher (the last three are turned off in `features.ts`).
- Environment: local backend on the **production** Supabase database, with **Razorpay test keys** (you'll provide them). Test orders and bookings get an obvious marker, such as the name "E2E Test", so they're easy to clean up.

## Baseline (checked on 2026-12-10)
- `apps/web` type-checks with **0 errors**. TypeScript is not in strict mode.
- There's **no ESLint, no frontend tests and no end-to-end tests**. The backend has Node unit tests.
- CI runs the web typecheck and build, and the backend syntax check and tests.

---

# Branch 1: `chore/rename-ishavya`
Goal: no "Nakshra" (or the even older "Aroham") left in code or user-facing text, except where it's knowingly kept below. Estimate: **about half a day**.

### 1.1 Rename
| What | Change |
|---|---|
| Package scope `@nakshra/*` (9 packages) | → `@ishavya/*`: package.json names, about 94 web/admin/package files and 17 mobile files (renamed so mobile still compiles), `tsconfig.base.json`, `apps/web/tsconfig.json` paths, `vite.config.ts` aliases, workspace dependencies |
| Root package `Nakshra`, `backend` package `Nakshra-backend` (+ description), admin's `"Nakshra": "file:.."` dependency | → `ishavya`, `ishavya-backend`, `"ishavya": "file:.."` |
| Lockfiles | regenerate `pnpm-lock.yaml` and `admin/package-lock.json` (only the name changes) |
| Components `WhyNakshra`, `NakshraLogoLoader` | → `WhyIshavya`, `IshavyaLogoLoader` (file and export renames) |
| User-facing text | `index.html` meta tags, `robots.txt`, WhatsApp pre-filled text (`shared-config/contact.ts`), sender name in order emails (`backend/services/notify.js`), `.env.example` sender name |
| Internal strings | email MIME boundary, Vite plugin name, comments, `apps/web/README.md` title, `netlify.toml` comment |
| Placeholder Meet links in `AstrologerOnboardingStatus.tsx` | `Nakshra-round1/2` → `Ishavya-round1/2` |
| Supabase OTP email template (`infra/email/`) | text → Ishavya. **You'll also need to paste it into the Supabase dashboard**, because changing the file doesn't change production. |
| Gorse files | comments; `seed-nakshra.js` → `seed-ishavya.js` (+ README) |
| Backend test fixtures | `NAKSHRA10` in `coupons.test.js` → `ISHAVYA10`. It's mocked test data, so the database isn't affected. |
| Root `README.md` | brand → Ishavya |
| "Aroham" leftovers (**approved**) | `aroham_admin_token` → `ishavya_admin_token` (admins sign in again), `aroham-admin-portal` names, admin health-check name, login placeholder, sample email |

### 1.2 Keep on purpose
- **Domains and URLs:** `nakshra.in`, `*.onrender.com`, the Vercel preview URL, the keep-warm workflow, email addresses `@nakshra.in`.
- **Render service names in `render.yaml` and `infra/gorse/render.yaml`.** Renaming them would create *new* Render services when the config next syncs.
- **SQL files already run in `infra/db/`, `backend/*.sql`.** They're history; editing them doesn't change the database.
- **Historical notes** (`nakshra_rebrand_changelog.md`, `review.md`, etc.) and the `docs/Nakshra_*.pdf`.
- **Social links** `instagram.com/Nakshra.in` etc. (kept for now, listed in `later.md`).
- **The `NAKSHRA10` coupon in the database** (kept for now, listed in `later.md`).

### 1.3 Checks
1. `pnpm install`, then web typecheck, web build, backend tests.
2. Search audit: the only remaining `nakshra|aroham` matches are the ones kept on purpose in 1.2. I'll attach that list to the PR.
3. Run the app locally: home, shop, product, cart, login, checkout up to payment, consult page, `/admin` login.
4. You test it and sign off, then it's merged.

---

# Branch 2: `refactor/web-logic-layer`
Goal: every page becomes **a hook (logic) plus a view (props only)**, so branch 3 swaps views without touching logic. **The UI doesn't change in this branch.** Estimate: **4–5 days** including tests.

## 2.1 Target structure
```
apps/web/src/                      (renamed from visual/, approved)
  app/          App.tsx, providers.tsx (QueryClient, Auth, Cart, Wishlist), router/
  lib/          queryClient, razorpay (one loader), pincode lookup, storage keys, ApiError
  features/
    <feature>/
      api.ts          ONLY place that calls the backend (via @ishavya/shared-api)
      queries.ts      React Query keys + hooks for reads and writes
      use<Thing>.ts   page "view model": state + actions + loading/error
      components/     views: props in, events out, nothing else
      index.ts        what other code may import
  pages/        thin pages: const vm = useX(); return <XView {...vm} />
  shared/ui/    current design-system components (moved from app/components/ui)
```
**Enforced by lint:** anything in `components/` or `pages/` that imports `shared-api`, `supabase` or `fetch`, or touches `localStorage`/`sessionStorage`, fails the lint check. That stops the separation from slowly breaking.

**Shared packages** (`@ishavya/shared-auth`, `shared-state`, `shared-hooks`, ...) keep their current API. Auth, Cart and Wishlist stay as global state. Web hooks build on top of them.

## 2.2 Features and their hooks
Each hook is designed with the **agency's flows** in mind (full-page cart, one-page checkout, slot booking), so branch 3 doesn't need to change hooks.

| Feature | Hook(s) — what they expose | Current code it replaces |
|---|---|---|
| **addresses** (shared by checkout and account) | `useAddresses()` → list, isLoading, add, update, remove, saving, errors; `usePincodeLookup(pin)` → city/state | duplicate code in `ShippingPage` and `ProfilePage` (both 900+ lines) |
| **checkout** | `useCheckout()` → address selection, delivery estimate, payment method (online/COD), coupon, totals, `placeOrder()` (creates order → Razorpay → verify; or COD), status/error; `useOrderResult(orderId)` | `ShippingPage`, `PaymentPage`, `ConfirmationPage` + the browser-storage hand-off between them |
| **account** | `useProfile()` (read/edit), `useOrders()` (list, expand, cancel) | `ProfilePage` |
| **auth** | `useEmailOtpLogin()` → send OTP, verify, resend timer, complete profile, redirect after login | `AuthPage` (astrologer mode kept as is) |
| **catalog** | `useShop()` → filters, sort, view mode, filtered list | `ShopPage` |
| **product** | `useProductDetail(slug)` → product, variants, gallery, qty, add to cart, wishlist, share, delivery check, recommendations, reviews | `ProductDetailPage` |
| **cart** | `useCartPage()` → items, qty, remove, coupon, totals, go to checkout | `CartSidebar` + `CartContext` toast |
| **wishlist** | `useWishlistPage()` | `WishlistPage` |
| **consult** | `useAstrologers()` (list, filter, search); `useSlotBooking(astroId)` (days, slots, pick/merge adjacent, price, pay, release on failure); `useMyBookings()` (upcoming/past, countdown, can start chat); `useConsultChat(bookingId)` (session, messages, live socket, send, end, time left); `useChatHistory()` | `ConsultPage`, `BookSlotModal`, `YourBookingsModal`, `PastHistoryModal`, `ConsultChatModal`, `useConsultSocket` |
| **orders** | `useTrackOrder()` | `TrackOrderPage` |
| **content** | `useContactForm()`, `useNewsletter()` | `ContactUsPage`, `Newsletter` |
| **notifications** | small toast store: logic publishes "added to cart", the UI decides how to show it | toast drawn inside `CartContext` |

## 2.3 Behaviour changes (approved)
Today several pages read the same data from three places: browser storage, Supabase directly, and the backend API.
Proposed: **the backend API is the single source** for addresses, orders, profile and consult chat. The routes already exist (`/api/addresses`, `/api/orders`, `/api/auth/profile`, `/api/consult/*`). The browser caches and direct Supabase fallbacks go away.
- Pros: one source of truth, no stale or duplicated addresses, matches the README's security rule, much simpler hooks.
- Cons: if the backend is down, users see an error instead of a stale copy. React Query retries and shows a proper error state.
- Products and reviews stay on direct Supabase reads; they're public and that's intentional for speed.

## 2.4 Order of work (one commit per step, the app works after each)
1. **Tooling:** ESLint (typescript, react-hooks, boundary rules as warnings first), Vitest + React Testing Library + MSW (fake API), Playwright, React Query provider, CI updated.
2. **Safety-net tests on the CURRENT app (Playwright):** browse → product → add to cart → checkout (COD and Razorpay test) → order visible in account; logged-out → login redirect; address add/edit/delete; book a slot → pay (test) → appears in my bookings. These must pass before and after the refactor.
3. Move `visual/` → `src/`, create the folder skeleton.
4. `lib/` (Razorpay loader, pincode, storage keys, ApiError) + `addresses` feature.
5. `checkout` (biggest risk: payments). The current 3 pages run on `useCheckout` through a shared checkout layout, so nothing changes visually.
6. `account`, then `auth`.
7. `catalog`, `product`, `cart`, `wishlist`, `notifications`.
8. `consult` (slots, payment, bookings, chat socket).
9. `orders`, `content`. Boundary lint goes from warning to error; dead code removed.
10. Every hook has unit tests (MSW), the Playwright suite passes, I do a manual check, then you test and sign off.

## 2.5 Done when
- No page or view calls the API, Supabase or browser storage directly (enforced by lint).
- The unit and end-to-end tests pass, both locally and in CI.
- Typecheck and build are clean, and the UI looks the same as before.

---

## Decisions (2026-12-10)
- Q1 Remove the Aroham leftovers too: **yes**.
- Q2 Social links: **keep for now**, listed in `later.md`.
- Q3 `NAKSHRA10` coupon: **keep for now**, listed in `later.md`.
- Q4 Rename `visual/` → `src/`: **yes**.
- Q5 Backend API as the single source: **yes**.
- Q6 The backend env will come from the Render download. See "Needed before starting" below.
- Q7 Mock OTP for automated tests: **yes**.

## More decisions (2026-12-10)
- **Merging:** Claude merges each branch into `main` once typecheck, build and all tests pass. That makes it go live, since Render and Vercel auto-deploy `main`.
- **Razorpay:** you add `rzp_test_` keys to `backend/.env`. Until then, the online-payment tests are skipped.
- **Slot-booking end-to-end test:** the booking and payment API calls are faked inside the test. No real astrologer slots are held.
- **Render:** `nakshra-backend-yashasvi` was suspended on 2026-12-10.
- **Local ports:** the backend runs on **5050** locally (macOS AirPlay Receiver holds 5000). This is set in `backend/.env` and `apps/web/.env.local`.

## Needed before starting (done, except the Razorpay test keys)
1. **`backend/.env`** placed in the repo by you (the Render download). Git already ignores it; don't paste the contents into chat.
2. **Razorpay test keys** (`rzp_test_...` key ID + secret) put into that file in place of the live ones.
3. **Local-only overrides** in the same file, so local testing can't affect real customers or shipments:
   ```
   RAZORPAY_KEY_ID=rzp_test_...
   RAZORPAY_KEY_SECRET=...
   SHIPROCKET_ENABLED=false        # otherwise test orders create real shipments
   ALLOW_MOCK_AUTH=true            # OTP is always 111111, no emails sent
   OTP_FORCE_MOCK=true
   CORS_ALLOWED_ORIGINS=http://localhost:5173
   SENTRY_ENVIRONMENT=local        # keeps local errors out of production reports
   ```
4. Your sign-off on this plan.

## Lint boundary (branch 2)
`apps/web/.oxlintrc.json`: pages and components may not import `@ishavya/shared-api` / `@ishavya/shared-services` or use `fetch`, `localStorage`, `sessionStorage` — that lives in `src/features/<x>/api.ts` and hooks. It is an **error**. The second override keeps these at **warn** until they're moved: the astrologer dashboard and onboarding (not in the customer launch), the AI chat widget, Kundli modal and community comments (switched off in `src/config/features.ts`), and the newsletter (deferred).
