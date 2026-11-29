# Nakshra — Session Work Summary (`om_work.md`)

A complete record of all fixes, security updates, UI improvements, and environment configurations implemented in this session.

---

## 1. Environment & Startup Setup

- **Backend (`backend/.env` & `backend/server.js`)**
  - Updated `backend/server.js` to load `.env` relative to `__dirname` (`path.join(__dirname, ".env")`) so starting Node from any directory reliably loads `backend/.env`.
  - Configured production-aligned flags in `backend/.env`:
    - `NODE_ENV=production`
    - `TEST_COUPON_ENABLED=false`
    - `ENABLE_DEBUG_ROUTES=false`
    - `CORS_ALLOWED_ORIGINS=http://localhost:5180,http://localhost:5173,http://localhost:3000`
    - `PHONE_OTP_MOCK=true` (temporary mock for Twilio SMS OTP only; Email OTP & JWT remain live/production)
- **Web (`apps/web/.env`)**
  - `VITE_OTP_LENGTH=8` (matches Supabase Auth email OTP length)
  - `VITE_TEST_COUPON=false`
  - `VITE_ROBOTS=index, follow` (eliminates Vite's `%VITE_ROBOTS%` missing-env warning in `index.html`)
- **Run Commands**
  - Backend: `cd backend && corepack pnpm install --ignore-workspace && node --watch server.js`
  - Web: `corepack pnpm install && corepack pnpm --filter @nakshra/web dev`

---

## 2. Authentication, Session & OTP Fixes

- **Fixed `422 email_exists` Deadlock (`backend/routes/auth.js`)**
  - Supabase returns `"A user with this email address has already been registered"` (`code: "email_exists"`), which previously failed the `/already (registered|exists)/i` check.
  - Added `isEmailExistsError()` and paginated `findAuthUserByEmail()` in `findOrCreateUser` and `/signup`.
  - Synced `findOrCreateAstrologer` to use `authUserId` (creating/matching `auth.users`) so astrologer IDs align with Supabase Auth.
  - Moved `requireAuth` import to the top of `backend/routes/auth.js` to prevent `ReferenceError`.
- **Stateless JWT & Removal of Browser Supabase Noise**
  - `packages/shared-services/src/supabase.ts`: Converted `applySupabaseAuth`, `ensureSupabaseSession`, and `initSupabaseAuthFromStorage` to lightweight no-ops, eliminating `403 /auth/v1/user` errors.
  - `packages/shared-auth/src/AuthContext.tsx`:
    - Removed redundant `handleUserSupabaseSync()` (`POST /rest/v1/users 401`).
    - Removed 60s interval & `visibilitychange` background polling; verification now runs once on load and on explicit `verifySession()`.
    - Skipped shopper cart/order sync for `astrologer` sessions.
    - Added `toMinimalSession()` so `localStorage` (`Nakshra_mock_session`) and `Nakshra_session` cookie store only `{ id, role, user_metadata: { full_name } }` without leaking email or phone PII.
  - `apps/web/visual/components/auth/AuthPage.tsx`:
    - Removed `Nakshra_registered_user_email_*` and `Nakshra_registered_user_phone_*` `localStorage` caches.
    - Guarded `/api/auth/email-by-phone` so it is only called when a 10-digit phone number is present.
- **Root Cause Identified for Production Render OTP Failure**
  - Diagnosed `500 unexpected_failure: Error sending magic link email` on Render as `451 "Authentication failed: Maximum credits exceeded"` from SendGrid in Supabase Auth logs, and guided switching Supabase Custom SMTP to Zoho Mail.

---

## 3. Astrologer Onboarding Wizard & Portal

- **Twilio SMS OTP Integration**
  - `backend/services/otp.js`: Added `sendPhoneOtp(phone, countryCode)` and `checkPhoneOtp(phone, code, countryCode)` (independent of email `OTP_PROVIDER`, with `PHONE_OTP_MOCK=true` support).
  - `backend/routes/auth.js`: Added rate-limited, authenticated `POST /api/auth/phone/send` and `POST /api/auth/phone/verify` endpoints that persist the verified phone server-side.
  - `backend/routes/astrologerOnboarding.js`: Added server-side verification in `POST /api/admin/onboarding/applications` ensuring `astrologers.phone` is verified and pinned to the submitted application.
- **Wizard UX, Draft Persistence & Validations (`apps/web/visual/components/astrologer/AstrologerOnboardingWizard.tsx`)**
  - Wired Step 1 to `/auth/phone/send` and `/auth/phone/verify`, removed fake `setTimeout` and auto-verify bypass, and auto-advances to Step 2 upon OTP verification.
  - Initialized `mobile` as empty (`""`) with strict 10-digit numeric input and 6-digit numeric OTP validation.
  - Pre-filled and locked **Full Legal Name** and **Email Address** in Step 2 from the signed-in user's session.
  - Persists wizard step & non-sensitive draft fields in `localStorage` (`Nakshra_astro_wizard_draft_<id>`), filtering empty values and clearing on submit.
  - Replaced native `<select>` elements with `@radix-ui/react-select` (`CurvedSelect`) for Country Code, Gender, and Government ID Type.
  - Added dynamic labels, input sanitization, and Indian format validation for **Aadhaar** (12 digits), **PAN** (`^[A-Z]{5}[0-9]{4}[A-Z]$`), **Passport** (`^[A-Z][0-9]{7}$`), **Voter ID / EPIC** (`^[A-Z]{3}[0-9]{7}$`), **Bank Account** (9–18 digits), and **IFSC** (`^[A-Z]{4}0[A-Z0-9]{6}$`).
- **Stopped 30s Onboarding Status Polling & Added Navbar Indicator**
  - Removed 30-second `setInterval` polling in `AstrologerDashboard.tsx` and `AstrologerOnboardingStatus.tsx` (now fetches once on mount/login).
  - Added an **Onboarding** button with a pulsing amber indicator in `Nav.tsx` (desktop + mobile) and `AstrologerDashboard.tsx` header, visible only when logged in as an astrologer whose onboarding is not yet `APPROVED` / `ACTIVATED` / `is_live`.

---

## 4. Shop, Cart, Wishlist & Checkout Improvements

- **Landing Page "Purpose & Benefit" Section**
  - `apps/web/visual/components/home/ProductsAndCombos.tsx`: Added interactive **Purpose & Benefit — Shop by Intention** pills with live counts and product cards.
  - `apps/web/visual/pages/ShopPage.tsx`: Added `?purpose=` query parameter support so **"View all"** deep-links directly to the filtered Shop view.
- **Wishlist DB Persistence (`backend/routes/wishlist.js`, `backend/server.js`, `packages/shared-state/src/WishlistContext.tsx`)**
  - Created `GET /api/wishlist` and `PUT /api/wishlist` (`requireAuth`) backed by `user_wishlists` via `SERVICE_ROLE_KEY`.
  - Updated `WishlistContext.tsx` to use `/api/wishlist` instead of failing browser RLS writes, and stopped duplicating logged-in wishlists or empty arrays in `localStorage`.
- **Cart Live DB Price Sync & `localStorage` Cleanup (`packages/shared-state/src/CartContext.tsx`, `packages/shared-hooks/src/useProducts.ts`)**
  - Added `reconcilePricesFromDb()` on mount and `openCart()`, plus `GET /api/cart` sync for logged-in users, and updated `addToCart` to refresh `product` details on existing items.
  - Added a 60s TTL (`PRODUCTS_TTL_MS`) to `useProducts.ts` so product cards pick up DB price updates during navigation.
  - Removed direct browser `user_carts` upserts and prevented storing empty `[]` arrays in `localStorage`.
- **Shipping Address in Order Summary (`apps/web/visual/pages/PaymentPage.tsx`, `apps/web/visual/pages/ConfirmationPage.tsx`)**
  - Added a **Shipping To** section (recipient name, phone, full address, and `Change` link) to the Order Summary sidebar on `PaymentPage.tsx` and the confirmation card on `ConfirmationPage.tsx`.

---

## 5. OWASP Top 10 Security Hardening

- **A01:2021 — Broken Access Control / IDOR (`backend/routes/payments.js`)**
  - Added order ownership verification (`order.user_id === req.user.id`) and payment-order binding (`pay.razorpay_order_id === razorpay_order_id`) to `POST /api/payments/verify`, and ownership verification to `POST /api/payments/failed`.
- **A01 / A07:2021 — PII Exposure & Enumeration (`backend/routes/auth.js`)**
  - Minimized `GET /api/auth/user-by-email` response to `{ exists: true, status }` (no unauthenticated PII).
  - Protected `GET /api/auth/email-by-phone` with `requireAuth` and strict 10-digit phone validation.
  - Protected `POST /api/auth/signup` with `requireAuth`.
- **A03 / A04:2021 — Input Validation (`backend/routes/addresses.js`)**
  - Enforced required fields, 10-digit `phone`, and 6-digit `pincode` validation on both `POST /api/addresses` and `PUT /api/addresses/:id`.


