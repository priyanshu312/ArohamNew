# Nakshra — Session Work Summary (`om_work.md`)

A complete record of all fixes, security updates, UI improvements, and environment configurations implemented across sessions.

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

---

## 6. Monorepo Unification, Admin Integration & Logging Security

- **Unified Startup (`scripts/start-all.mjs`, `backend/server.js`)**
  - Consolidated `npm start` / `npm run dev` to run only `backend` (port `5000`) and `web` (port `5173`), retiring the standalone admin server process.
  - Mounted admin API routes (`/api/admin/auth`, `/api/admin/products`, `/api/admin/users`, `/api/admin/astrologers`, `/api/admin/coupons`, `/api/admin/desk/onboarding`) directly on `backend/server.js` via `mountEsmRouter()` dynamic ESM import bridge.
  - Preserved backend `PORT` when loading `admin/.env` in `backend/server.js` so `PORT=5001` never overrides port `5000`.
  - Migrated `admin/server/middleware/adminAuth.js` from `jsonwebtoken` to Node built-in `crypto` HS256 verification.
  - Extracted `admin/src/AdminPortalRoot.tsx` (used by `admin/src/App.tsx` and `/admin` in `apps/web`), updated `admin/src/config/apiConfig.ts`, and added `dedupe`, `fs.allow`, and `@admin` / `react-router-dom` aliases in `apps/web/vite.config.ts`.
  - Fixed `express-rate-limit` validation error in `backend/middleware/rateLimit.js` (`validate: false`).
- **Token Log Redaction (`backend/server.js`)**
  - Redacted `?token=` query parameters in HTTP request logs (`[HTTP] GET /ws?token=[REDACTED]`) so raw JWTs are never printed to server logs.

---

## 7. Real-Time WebSocket Consultation & Lifetime WhatsApp-Style Chat

- **WebSocket Hub & Client Hook (`backend/services/wsHub.js`, `backend/middleware/auth.js`, `apps/web/visual/hooks/useConsultSocket.ts`)**
  - Implemented zero-dependency RFC 6455 WebSocket server at `/ws?token=...` with 30s ping keepalive, `authenticateToken()` verification, and exponential backoff reconnect (`useConsultSocket`).
  - Pushes real-time `session:new`, `session:status`, and `chat:message` events to connected user and astrologer sockets, replacing high-frequency polling (also reduced `/api/consult/astrologers` polling to 30s).
- **Single Lifetime Chat Thread per User & Astrologer (`backend/routes/consult.js`, `apps/web/visual/pages/ConsultPage.tsx`, `apps/web/visual/pages/AstrologerDashboard.tsx`)**
  - Added `findOrCreateLifetimeSession()` used by both `POST /api/consult/sessions` and `POST /api/consult/bookings/:id/chat` so a user and astrologer share one continuous lifetime thread across consultations.
  - Updated `startConsultation` in `ConsultPage.tsx` to adopt the returned `session` ID from `POST /api/consult/sessions`.
  - Fixed duplicate/out-of-sync user messages in `ConsultPage.tsx` by removing the legacy `Nakshra_live_chat_<id>` `localStorage` + `handleStorage` replay and adding `formatDbMessage()` + `upsertMessage()` deduplication.
  - Fixed lifetime session re-ringing in `AstrologerDashboard.tsx` (`session:new` clears stale `acceptedSessionIds` and bases `pendingSession` / `isPending` / `isAccepted` directly on `s.status`).
- **Read-Only Enforcement & Past Transcripts (`backend/routes/consult.js`, `apps/web/visual/pages/ConsultPage.tsx`, `apps/web/visual/components/consult/PastHistoryModal.tsx`, `apps/web/visual/pages/AstrologerDashboard.tsx`)**
  - Enforced `403` on `POST /api/consult/sessions/:id/messages` when session status is `completed`, `ended`, or `declined`; kept `GET /api/consult/sessions/:id/messages` readable (limit bumped to `500`, max `1000`).
  - Removed quick-reply buttons, hid `End Session`, switched header badge to `Ended`, and guarded `sendMessage()` in `AstrologerDashboard.tsx` once a session ends.
  - Updated `openUserHistoryModal()` and `viewPastSessionChat()` in `ConsultPage.tsx` to load via `GET /api/consult/sessions` and `GET /api/consult/sessions/:id/messages` (bypassing browser RLS).
  - Fixed flex scrolling (`min-h-0`) in `AstrologerDashboard.tsx` and `PastHistoryModal.tsx` so complete transcripts scroll cleanly on desktop and mobile.

---

## 8. Slot Availability, Multi-Slot Booking & Consecutive Slot Merging

- **Astrologer Slot & Fee Persistence (`backend/routes/astrologerOnboarding.js`, `apps/web/visual/components/astrologer/SlotAvailabilityPanel.tsx`)**
  - Updated `PUT /api/admin/onboarding/profile` to persist `weekly_slots`, `consultation_fee`, and `is_online` with `upsert` fallback and explicit error reporting; wired `SlotAvailabilityPanel.tsx` to save via the authenticated backend API.
- **Multi-Slot Booking & Validation (`backend/services/slotBookings.js`, `backend/routes/consult.js`, `apps/web/visual/components/consult/BookSlotModal.tsx`)**
  - Removed the `is_premium` restriction in `getBookableAstrologer()` and the strict UTC-alignment check in `isOfferedSlot()`.
  - Updated `POST /api/consult/bookings` to accept `slotStarts[]`, validate against `listOpenSlots(astro.weekly_slots, taken)`, scope `holdSlot()` cleanup (`ownErr`) per `slot_start`, and handle `slot_bookings.razorpay_order_id` uniqueness via `saveBookingOrderIds()` (`orderId` + `${orderId}#${idx}`) with matching updates in `confirmSlotBooking()` and `/release`.
  - Added `infra/db/2026-11-30_multi_slot_order_index.sql` to replace the unique constraint on `slot_bookings.razorpay_order_id` with a non-unique index.
  - Added pre-payment **Review Before Payment** screen and selected-slots bar in `BookSlotModal.tsx`, plus temporary dummy payment mode (`dummy: true`) guarded in `consult.js` so `NODE_ENV=production` rejects `dummy` unless `ALLOW_DUMMY_SLOT_PAYMENT=true`.
  - Made `BOOKING_LEAD_MINUTES` env-configurable (`60` in production, `5` in dev).
- **Consecutive Slot Merging (`apps/web/visual/components/consult/slotTime.ts`, `ConsultPage.tsx`, `YourBookingsModal.tsx`, `BookSlotModal.tsx`, `SlotAvailabilityPanel.tsx`)**
  - Added `mergeConsecutiveSlots()` and `mergeConsecutiveBookings()` so adjacent slots (e.g. `10:00` + `10:30` → `10:00 am – 11:00 am`) display as one combined block across user bookings, review/confirmation screens, and astrologer upcoming bookings, and `startBookedChat()` selects the currently active underlying slot ID.
- **Your Bookings UI (`apps/web/visual/components/consult/ConsultHero.tsx`, `YourBookingsModal.tsx`)**
  - Styled **Your Bookings** in `ConsultHero.tsx` as a full-width maroon gradient card button matching the `1 ONLINE` card above it, with icon badge, subtitle, and count pill.
  - Added `YourBookingsModal.tsx` with 1-hour live countdown (`Starts in MM:SS`) and locked `Start Chat` until slot start; removed the `"Countdown starts 1 hr before slot"` text while keeping the 1-hour countdown behavior.

---

## 9. Astrologer Workstation UI, Duration Logs & Remedy Search

- **Workstation Tabs, Seeker Names & Message Timestamps (`backend/routes/consult.js`, `apps/web/visual/pages/AstrologerDashboard.tsx`)**
  - Removed the `completed` filter tab on the astrologer workstation, leaving only **`all`** and **`active`**.
  - Enriched `GET /api/consult/sessions` with `user_name` and `user_email` from `users`, and added timestamps (`HH:MM` or `DD Mon, HH:MM`) to every message bubble in `AstrologerDashboard.tsx`.
  - Extracted `ProfileSettingsTab.tsx` and `ProfileCompletionModal.tsx` from `AstrologerDashboard.tsx`.
- **Per-Slot-Window Duration Logs (`infra/db/2026-11-30_chat_duration_logs.sql`, `backend/routes/consult.js`, `AstrologerDashboard.tsx`)**
  - Added `chat_duration_logs` table migration and server-side helpers (`mergeBookedWindows`, `findSlotWindow`, `formatDurationSecs`, `parseDurationSecs`) with automatic `chat_messages` fallback.
  - Sums multiple start/end chat rounds inside each booked slot window (e.g. `10:00 am – 12:00 pm`) separately from other windows (e.g. `2:00 pm – 4:00 pm`), records a centered summary pill in chat, shows the **Duration Logs** bar above messages, and displays `last_duration` under the timestamp on queue cards.
- **Searchable Sacred Remedy Picker (`apps/web/visual/pages/AstrologerDashboard.tsx`)**
  - Removed the 15-item limit and horizontal scroll from **Recommend Sacred Remedy Item**; loads all active `products` alphabetically and provides a search input + `Browse All (N)` vertical dropdown.

---

## 10. Astrologer Earnings Settlement & Profile Reload Fix

- **Completion-Time Earnings Settlement (`backend/services/slotBookings.js`, `backend/routes/consult.js`, `AstrologerDashboard.tsx`)**
  - Removed early `astrologer_transactions` insertion from `confirmSlotBooking()` so future slots are not credited before completion.
  - Settled `astrologer_transactions` server-side in `PATCH /api/consult/sessions/:id/status` on session end (for both booked slots and live chats, bypassing browser RLS) and updated `GET /api/consult/earnings/mine` to include completed `CONFIRMED` `slot_bookings` (`slot_end <= now`) credited at `slot_end`.
  - Updated `AstrologerDashboard.tsx` to refresh `fetchDatabaseData()` on WebSocket `session:status` updates so **Today's Earnings** updates immediately when a slot/chat ends.
- **Profile Reload Persistence (`apps/web/visual/pages/ProfilePage.tsx`)**
  - Updated `ProfilePage.tsx` to load personal details via `GET /api/auth/profile` first (with `supabase.from("users")` fallback) so Email, Phone, Gender, DOB, and City of Birth persist across page reloads.

---

## 11. Maintenance & Cleanup Scripts

- **`backend/scripts/cleanup-chats.js`**: One-time script to reset `slot_bookings.chat_session_id` and wipe `chat_messages` and `chat_sessions`.
- **`backend/scripts/cleanup-users-keep-om.js`**: Dry-run-by-default (`--confirm` to execute) cleanup script to remove all user accounts and dependent records except `om`.

---

## 12. Pending Repo Cleanup & Optimization (Next Session)

- Full codebase audit & cleanup in a fresh session inside `C:\Users\hp\PycharmProjects\ArohamNew-main`:
  - Fold `admin/src` into `apps/web` and `admin/server/routes` into `backend/` cleanly (removing duplicate `admin/package.json` & `admin/node_modules`).
  - Restructure `apps/web/visual/` to standard `src/` layout, remove verified dead/unused files, and verify with `typecheck`, `build`, and `npm start`.
