# Ishavya — Sacred Vedic Commerce & Live Astrology Platform

Full-stack monorepo powering **Ishavya**: an e-commerce storefront for temple-energized Vedic products, a real-time consultation & slot-booking platform with verified Vedic astrologers, a Kundli generator, an Expo mobile app, and an integrated Admin Portal.

> **New to the codebase?** Start with the [System Architecture](#system-architecture) diagram and [How Key Flows Work](#how-key-flows-work) below, then follow [Local Setup & Running](#6-local-setup--running) to boot everything with a single `npm start`.

---

## System Architecture

```mermaid
flowchart LR
  Web["Web App + /admin UI\n(apps/web · :5173)"] -->|REST + /ws| Backend["Backend Express + WS\n(backend/ · :5000)"]
  Mobile["Mobile App\n(apps/mobile · Expo)"] -->|REST + /ws| Backend
  Backend -->|ESM Bridge /api/admin/*| AdminAPI["Admin Routes\n(admin/server/)"]
  Backend -->|Service Role| DB["Supabase\n(Postgres + Auth + RLS)"]
  DB -->|Custom SMTP| Zoho["Zoho Mail\n(Email OTPs)"]
  Backend --> Razorpay["Razorpay\n(Payments & Webhooks)"]
  Backend --> Twilio["Twilio\n(SMS OTP)"]
  Backend --> Shiprocket["Shiprocket\n(Shipping & Tracking)"]
```

---

## How Key Flows Work (For New Developers)

1. **Authentication (Email OTP + Stateless JWT)**
   - Users & astrologers sign in via Email OTP (`POST /api/auth/otp/send` → Supabase Auth sends via **Zoho Mail SMTP** → `POST /api/auth/otp/verify` issues an HS256 JWT stored as `Ishavya_auth_token`).
   - Protected tables (`users`, `coupons`, `slot_bookings`, `chat_sessions`, `chat_messages`, `astrologer_transactions`) are locked down by Supabase RLS — **always read/write them through the backend `/api/*`**, not directly from the browser.

2. **Shop Checkout & Coupons**
   - Coupons are never downloaded to the browser. When a shopper enters a code, `CartContext` calls `POST /api/orders/validate-coupon` to verify just that code.
   - `POST /api/orders` recalculates prices on the server from DB product prices, creates a Razorpay order, and verifies payment via both the browser (`/api/payments/verify`) and Razorpay's webhook (`/api/payments/webhook`).

3. **Consultation Slots, Lifetime Chat & Earnings**
   - **Slots**: Astrologers publish weekly IST half-hour slots (`astrologers.weekly_slots`). Users can book one or multiple slots; adjacent slots (e.g. `10:00` + `10:30`) merge automatically in the UI, and a 1-hour countdown unlocks `Start Chat`.
   - **Real-Time Chat**: `backend/services/wsHub.js` runs a WebSocket server at `/ws?token=...` (`useConsultSocket.ts` on web). Each `(user_id, astrologer_id)` pair shares **one lifetime WhatsApp-style `chat_sessions` thread** across consultations.
   - **Duration Logs & Earnings**: Ending a session (`PATCH /api/consult/sessions/:id/status`) logs the round inside its booked slot window (`chat_duration_logs`) and settles `astrologer_transactions` on the server (completed slots only count toward earnings once `slot_end <= now`).

4. **Admin Portal (`/admin`)**
   - Admin UI (`admin/src/AdminPortalRoot.tsx`) is rendered inside `apps/web` at `/admin` via `@admin/*` aliases.
   - Admin API (`admin/server/routes/*.js`, ESM) is mounted onto `backend/server.js` (CommonJS) at `/api/admin/*` via `mountEsmRouter()` so only one backend process runs.

### Common Gotchas
- **CommonJS vs. ESM**: `backend/` is CommonJS (`require`), while `admin/server/` is ESM (`import`). Keep imports consistent inside each folder.
- **No Secret Leakage**: Never put `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, or `RAZORPAY_KEY_SECRET` into `apps/web/.env` (`VITE_*` variables are bundled into client JS).
- **Local Testing Mode**: Set `PHONE_OTP_MOCK=true` in `backend/.env` for mock SMS OTP (`111111`), and keep `TEST_COUPON_ENABLED=false` in production.

---

## 1. Repository Structure

```text
.
├── apps/
│   ├── web/                    # Customer storefront + Astrologer portal + /admin UI (Vite + React + Tailwind)
│   └── mobile/                 # Mobile app (Expo + React Native)
├── packages/                   # Shared workspace packages (@ishavya/*)
│   ├── shared-api/             # Fetch wrapper, API_BASE detection, shipping/astrology clients
│   ├── shared-auth/            # AuthContext, OTP & token session management
│   ├── shared-config/          # Theme tokens (MAROON, GOLD, IVORY, fonts) & static data
│   ├── shared-hooks/           # useProducts, useReviews, etc.
│   ├── shared-services/        # Supabase & Firebase client setup
│   ├── shared-state/           # CartContext (server coupon validation) & WishlistContext
│   ├── shared-types/           # Shared TypeScript interfaces
│   ├── shared-utils/           # Storage, UUID, env, order number helpers
│   └── shared-validation/      # Form & input validation helpers
├── backend/                    # Express API + RFC 6455 WebSocket server + Admin API bridge
│   ├── config/                 # Supabase (service role), Razorpay
│   ├── middleware/             # JWT/Firebase/Supabase auth + express-rate-limit
│   ├── routes/                 # REST route modules (/api/*)
│   ├── services/               # Order, payment, OTP, session JWT, slotBookings, wsHub, Shiprocket
│   ├── scripts/                # Syntax checks, Chrome install (Puppeteer), DB cleanup utilities
│   └── tests/                  # Node test runner unit tests (coupons, auth/OTP, slotBookings, payments)
├── admin/                      # Admin Portal UI (mounted at /admin in apps/web) & Admin ESM API routes
│   ├── src/                    # AdminPortalRoot, pages (Dashboard, Products, Users, Astrologers, Coupons)
│   └── server/                 # Admin auth (HS256 crypto JWT), routes, services
├── infra/
│   └── db/                     # PostgreSQL / Supabase SQL migrations
├── scripts/
│   └── start-all.mjs           # Unified local launcher (backend + web)
├── render.yaml                 # Render Blueprint for backend + admin API deployment
├── pnpm-workspace.yaml         # Workspace config (apps/*, packages/*)
└── package.json                # Root scripts (npm start / npm run dev / turbo build & typecheck)
```

---

## 2. Services & Runtime Architecture

| Service | Tech | Local URL / Port | Notes |
| --- | --- | --- | --- |
| **Backend API & WS** | Node.js 22+, Express, zero-dep WebSocket (`wsHub.js`) | `http://localhost:5000` (`ws://localhost:5000/ws`) | Service-role Supabase access, Razorpay, Shiprocket, Kundli PDF (Puppeteer), mounts `/api/admin/*` via `mountEsmRouter` |
| **Web Frontend** | React, Vite 6, Tailwind v4, React Router | `http://localhost:5173` | Customer storefront, Astrologer Workstation (`/astrologer`), and Admin Portal (`/admin`) |
| **Admin API** | ESM Express routes (`admin/server/routes/*`) | Mounted on Backend `/api/admin/*` | No separate process needed; shares port `5000` with `backend` |
| **Mobile App** | Expo ~54, React Native | `apps/mobile` | Shares `@ishavya/shared-*` packages |
| **Database & Auth** | Supabase (PostgreSQL + Auth + RLS) | Hosted | Public tables locked down via RLS; sensitive writes go through backend service role |
| **Payments** | Razorpay | Hosted | Orders, slot bookings, signature verification (`/verify`), and server-to-server `/api/payments/webhook` |
| **Shipping** | Shiprocket | Hosted | Rate check, order creation, AWB tracking, webhook |

---

## 3. Third-Party Services & Why We Use Them

| Service | Used For | Why |
| --- | --- | --- |
| **Supabase (PostgreSQL + Auth + RLS)** | Primary database, Row-Level Security, and Email OTP generation | Single managed Postgres database with RLS policies protecting user/astrologer/order/coupon tables while the backend uses `SUPABASE_SERVICE_ROLE_KEY` for trusted writes. |
| **Zoho Mail (Custom SMTP)** | Transactional Email OTP delivery (configured in Supabase Auth Custom SMTP) | Reliable email OTP delivery for user & astrologer logins without hitting SendGrid's free-tier credit limits. |
| **Twilio** | SMS OTP verification (`backend/services/otp.js`) | Verifies astrologer mobile numbers during onboarding (`PHONE_OTP_MOCK=true` supported for local dev). |
| **Razorpay** | Online payments for shop orders and 30-min consultation slots | Supports INR UPI/cards/netbanking, server-side signature verification (`/verify`), and asynchronous `payment.captured` webhooks (`/api/payments/webhook`). |
| **Shiprocket** | Shipping & order fulfillment (`backend/services/shiprocket/`) | Automated courier assignment, shipping rates, AWB tracking (`/api/orders/track`), and shipment status webhooks. |
| **Firebase Auth (Optional/Legacy)** | Token verification fallback in `backend/middleware/auth.js` | Allows existing Firebase-authenticated sessions to be verified seamlessly alongside Supabase/OTP JWTs when `FIREBASE_*` credentials are configured. |
| **Puppeteer + Swiss Ephemeris (`sweph-wasm`)** | Vedic Kundli chart calculation & PDF generation (`/api/kundli`) | High-precision planetary calculations in Node/WASM and headless Chrome rendering for downloadable Kundli PDFs. |
| **Groq & Gorse (Optional)** | AI remedy chat & product recommendations (`/api/chat`, `/api/recommendations`, `gorseFeedback.js`) | Powers optional conversational guidance and collaborative product recommendations when `GROQ_API_KEY` / `GORSE_URL` are set. |
| **Render & Vercel** | Cloud hosting (`render.yaml` + static frontend) | Render hosts the persistent Node.js Express + WebSocket (`/ws`) server; Vercel/Static Site hosts the Vite SPA (`apps/web/dist`). |

---

## 4. Features & API Endpoints

### Authentication & Profile (`/api/auth`)
- `POST /api/auth/otp/send` & `POST /api/auth/otp/verify` — Email OTP login/signup (Supabase Auth or mock/Twilio), issues HS256 app session JWT (`Ishavya_auth_token`).
- `POST /api/auth/phone/send` & `POST /api/auth/phone/verify` — Twilio SMS OTP (supports `PHONE_OTP_MOCK=true` in dev).
- `GET /api/auth/profile` & `POST /api/auth/profile` — Service-role backed profile fetch and partial update (`fullName`, `phone`, `gender`, `dob`, `tob`, `pobCity`, `pobState`, `pobCountry`, `address`).
- `POST /api/auth/claim-orders` — Attaches guest orders matching the signed-in user's verified email/phone.

### Shop, Cart, Wishlist, Coupons & Orders
- `GET /api/products` — Product catalogue.
- `GET /api/cart`, `POST /api/cart`, `DELETE /api/cart/:id` — Persistent cart synced with live DB prices.
- `GET /api/wishlist`, `PUT /api/wishlist` — Service-role backed wishlist (`user_wishlists`).
- `POST /api/orders/validate-coupon` — Server-side single-code coupon validation (`is_active`, expiry, `minimum_order`, `first_order_only`) without exposing the `coupons` table to the client.
- `POST /api/orders` — Validates stock/items, applies coupon, reserves stock, creates Razorpay order, returns authoritative `pricing`.
- `GET /api/orders/track` — Public order tracking by `NAK-XXXXXXXX` + email/phone.
- `POST /api/orders/:id/cancel` — Authenticated order cancellation.
- `POST /api/payments/verify`, `POST /api/payments/failed`, `POST /api/payments/webhook` — Dual payment verification path.
- `GET/POST/PUT/DELETE /api/addresses` — Customer shipping addresses with 10-digit phone & 6-digit pincode validation.
- `/api/shiprocket/*` — Shipping serviceability and tracking.

### Consultations, WebSockets & Slot Bookings (`/api/consult`, `/ws`)
- **WebSocket Hub (`/ws?token=...`)**: Authenticates user/astrologer tokens (`authenticateToken`), maintains 30s ping keepalive, and pushes `session:new`, `session:status`, and `chat:message` events in real time.
- **Lifetime WhatsApp-Style Chat**:
  - `POST /api/consult/sessions` & `POST /api/consult/bookings/:id/chat` reuse a single lifetime `chat_sessions` row per `(user_id, astrologer_id)` via `findOrCreateLifetimeSession()`.
  - `GET /api/consult/sessions` enriches astrologer queue items with `user_name`, `user_email`, `duration_logs` (grouped per booked slot window), and `last_duration`.
  - `PATCH /api/consult/sessions/:id/status` handles session start/end, computes round & slot-window duration logs (`chat_duration_logs` + `chat_messages` fallback), posts a summary pill, and settles `astrologer_transactions` server-side.
  - `GET /api/consult/sessions/:id/messages` & `POST /api/consult/sessions/:id/messages` (rejects writes with `403` once ended).
- **Slot Availability & Multi-Slot Booking**:
  - `GET /api/consult/astrologers/:id/slots` — Lists open 30-minute IST slots for the next 14 days (`BOOKING_LEAD_MINUTES` defaults to `0`, so any upcoming slot strictly in the future is bookable).
  - `POST /api/consult/bookings` — Holds multiple slots (`slotStarts[]`), creates a Razorpay order, handles `slot_bookings.razorpay_order_id` uniqueness, and confirms via `/bookings/:id/verify` or `/api/payments/webhook`.
  - `POST /api/consult/bookings/:id/release` — Releases held slots if the checkout modal is dismissed.
  - `GET /api/consult/bookings/mine` & `GET /api/consult/astrologers/:id/bookings` — Upcoming confirmed bookings (UI merges consecutive slots such as `10:00` + `10:30` into one block; user side shows a 1-hour live countdown before `Start Chat` unlocks).
  - `GET /api/consult/earnings/mine` — Returns settled `astrologer_transactions` plus completed `CONFIRMED` slot bookings (`slot_end <= now`).

### Astrologer Onboarding & Admin Portal (`/api/admin/*`)
- `POST /api/admin/onboarding/applications`, `GET /api/admin/onboarding/applications/:id`, `PUT /api/admin/onboarding/profile` — Astrologer onboarding wizard, status, weekly slots, consultation fee, and online status.
- `/api/admin/auth/*` — Admin login (mobile + MPIN, HS256 JWT).
- `/api/admin/products/*` — CRUD, CSV check/import, image gallery & URL verification, safe delete (hard-deletes unused products; archives `is_active: false` if referenced by `order_items`).
- `/api/admin/users/*`, `/api/admin/astrologers/*`, `/api/admin/coupons/*`, `/api/admin/desk/onboarding/*` — User/astrologer/coupon management and application review desk.

### Other Backend Routes
- `/api/kundli/*` — Vedic Kundli calculation & PDF generation (Puppeteer + Swiss Ephemeris).
- `/api/recommendations/*`, `/api/chat/*`, `/api/telemetry/*` — Product recommendations, AI/remedy chat helpers, telemetry.

---

## 5. Environment Variables

Create `.env` files locally (all `.env` files are gitignored):

### `backend/.env`
```env
PORT=5000
NODE_ENV=development
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_JWT_SECRET=<your-supabase-jwt-secret>

RAZORPAY_KEY_ID=<rzp_key_id>
RAZORPAY_KEY_SECRET=<rzp_key_secret>
RAZORPAY_WEBHOOK_SECRET=<rzp_webhook_secret>

CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
ENABLE_DEBUG_ROUTES=false
TEST_COUPON_ENABLED=false
PHONE_OTP_MOCK=true
# Optional:
# BOOKING_LEAD_MINUTES=0
# SHIPROCKET_ENABLED=false
# SHIPROCKET_EMAIL=
# SHIPROCKET_PASSWORD=
# SHIPROCKET_PICKUP_LOCATION=
# SHIPROCKET_PICKUP_PINCODE=
# SHIPROCKET_WEBHOOK_TOKEN=
```

### `admin/.env`
```env
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
JWT_SECRET=<long-random-secret>
ADMIN_SIGNUP_CODE=<optional-signup-code>
SUPER_ADMIN_MOBILES=<optional-comma-separated-10-digit-numbers>
```

### `apps/web/.env`
```env
VITE_API_BASE=http://localhost:5000/api
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
VITE_OTP_LENGTH=8
VITE_TEST_COUPON=false
VITE_ROBOTS=index, follow
```

---

## 6. Local Setup & Running

### Prerequisites
- **Node.js >= 20** (Node 22 recommended)
- **npm** and/or **pnpm 9.x** (`corepack enable`)

### Install Dependencies
```powershell
# Workspace packages + web
npm install

# Backend & Admin dependencies
cd backend && npm install && cd ../admin && npm install && cd ..
```

### Run Everything (Unified)
From the repository root:
```powershell
npm start
# or: npm run dev
```
This runs `scripts/start-all.mjs`, starting:
- **Backend + Admin API** on `http://localhost:5000` (with WebSocket `/ws`)
- **Web Frontend + Admin UI (`/admin`)** on `http://localhost:5173`

### Run Mobile App
```powershell
npm run dev:mobile
```

---

## 7. Database Migrations & Maintenance Scripts

SQL migrations live in `infra/db/`. Key migrations added for recent features:
- `infra/db/2026-09-24_premium_slot_bookings.sql` — `slot_bookings` table + double-booking partial unique index.
- `infra/db/2026-11-30_multi_slot_order_index.sql` — Replaces unique `razorpay_order_id` constraint with non-unique index for multi-slot batches.
- `infra/db/2026-11-30_chat_duration_logs.sql` — `chat_duration_logs` table for per-slot-window duration tracking.
- `infra/db/2026-11-30_coupons_rls.sql` — Enables RLS and revokes `anon`/`authenticated` reads on `public.coupons`.

Maintenance CLI scripts (run from repo root):
```powershell
# Wipe all chat_messages and chat_sessions (resets slot_bookings.chat_session_id)
node backend/scripts/cleanup-chats.js

# Dry-run: preview removing all users except 'om'
node backend/scripts/cleanup-users-keep-om.js
# Execute deletion:
node backend/scripts/cleanup-users-keep-om.js --confirm
```

---

## 8. Testing, Typechecking & Building

```powershell
# Backend unit tests (40 tests: coupons, auth/OTP, slotBookings, payments)
cd backend && pnpm test

# Monorepo TypeScript check (11 workspace packages)
npm run typecheck

# Production build
npm run build
```

---

## 9. Production Deployment

### Backend + Admin API (Render Web Service via `render.yaml`)
- **Root Directory**: `.` (blank)
- **Build Command**:
  ```bash
  cd backend && corepack pnpm install --ignore-workspace --no-frozen-lockfile && cd ../admin && corepack pnpm install --ignore-workspace --no-frozen-lockfile
  ```
- **Start Command**:
  ```bash
  cd backend && corepack pnpm start
  ```
- **Required Env Vars**: All keys from `backend/.env` + `admin/.env` (`JWT_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `RAZORPAY_*`, `CORS_ALLOWED_ORIGINS`). Do **not** set `PORT` manually on Render.

### Frontend (Vercel or Render Static Site)
- **Build Command**: `pnpm install && pnpm --filter @ishavya/web build` (or `npm run build`)
- **Output Directory**: `apps/web/dist`
- **Env Vars**: `VITE_API_BASE=https://<your-render-backend>.onrender.com/api`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_OTP_LENGTH=8`, `VITE_TEST_COUPON=false`.
