# Plan: Cash on delivery, cancellation and automatic refunds

Status: **Built 11 Dec 2026** (approved the same day). Returns are out of scope (they need the return policy decided first).

## Decisions already made (11 Dec 2026)

| Topic | Decision |
|---|---|
| COD fee | ₹29, shown at checkout as "COD fee ₹29 · Pay online and skip it" |
| COD limit | Orders up to ₹5,000 (after discount, before the fee). Above that, online payment only |
| Fake-order check | Shiprocket's WhatsApp/call COD confirmation, switched on in the Shiprocket dashboard (no code) |
| Cancelling | Customer can cancel until the parcel is picked up. After that: COD can refuse at the door; prepaid goes through returns |
| Consultations | Online payment only, never COD |
| Refunds | Automatic through Razorpay when a paid order is cancelled before shipping |
| Coupons | Apply to products only; the ₹29 COD fee is added after the discount and never discounted |
| Prepaid parcel returned by courier | Refunded by hand for now |
| Later | GoKwik (ML that hides COD for risky buyers) replaces the COD rules here |

Principle: Razorpay moves money, Shiprocket moves parcels and collects cash. Our code only records order state and calls them.

## How an order flows after this change

**Online (unchanged):** checkout → order PENDING → Razorpay → payment confirmed → CONFIRMED → sent to Shiprocket as Prepaid.

**COD (new):** checkout → server checks limit, adds ₹29 → order CONFIRMED straight away, `payment_method = COD`, payment row `COD_PENDING` → stock committed → sent to Shiprocket as COD with the amount to collect → Shiprocket's WhatsApp check → courier collects cash on delivery → Shiprocket "Delivered" → payment marked `COD_COLLECTED`.

**Cancel before pickup (both):** customer taps Cancel → Shiprocket order cancelled → order CANCELLED, stock put back → if it was paid online, Razorpay refund created (payment `REFUND_INITIATED`) → Razorpay's "refund processed" webhook (already handled) marks it `REFUNDED`.

**Courier returns the parcel (RTO):** COD → order CANCELLED, stock put back, nothing to refund. Prepaid → order CANCELLED, stock put back, payment `REFUND_PENDING`; you refund by hand from the Razorpay dashboard (decided 11 Dec; may deduct shipping).

## Changes

### Backend
1. **`services/orderService.js`**
   - `createPendingOrder(..., { cod })`: for COD, check the ₹5,000 limit (400 with a clear message), add `COD_FEE_PAISE = 2900` to the amount, store the fee in `payments.metadata.cod_fee`, set `orders.payment_method = 'COD'` (online: `'ONLINE'`).
   - Constants `COD_FEE_PAISE` and `COD_MAX_PAISE` in one config file, overridable by env (`COD_FEE_PAISE`, `COD_MAX_PAISE`) so they can change without a deploy of code.
   - `cancelOrder`: allowed while status is PENDING / CONFIRMED / PAYMENT_FAILED **and** not yet picked up (`SHIPPED`, `DELIVERED` refuse, as today). Adds: cancel at Shiprocket first if the order was sent there; if Shiprocket refuses because it's already picked up, the cancel is refused (409 "already shipped") and nothing changes. Then the existing DB/stock steps. Then the refund (step 3).
2. **`routes/orders.js` POST /**: when `paymentMode === "COD"` → no Razorpay order; call a new `confirmCodOrder(orderId)` and return `{ orderId, cod: true, amount, pricing }`. The client already reads this shape.
3. **`services/paymentService.js`**
   - Split today's `confirmOrder` into the payment part and a reusable `fulfilOrder(orderId)` (stock commit, Shiprocket push, confirmation email). Online calls both; COD calls `confirmCodOrder` → claim PENDING→CONFIRMED once (same lock as now) → `fulfilOrder`.
   - Shiprocket payload: `payment_method: "COD"` and `sub_total` = amount incl. fee for COD; `"Prepaid"` otherwise.
   - New `refundOrder(orderId)`: `razorpay.payments.refund(paymentId, { amount, speed: "normal", notes })`. Success → payment `REFUND_INITIATED` with the refund id in metadata. Failure → stays `REFUND_PENDING`, error logged, so it can be refunded from the Razorpay dashboard. Never blocks the cancellation.
4. **Shiprocket order id:** add `orders.shiprocket_order_id` (Shiprocket's cancel API needs it; today only the shipment id is stored). Save it in `fulfilOrder`. Orders created before this have none: they are cancelled and refunded as normal and the log says "cancel shipment manually in Shiprocket".
5. **`routes/shiprocket.js` webhook**
   - Delivered + COD → payment `COD_COLLECTED`.
   - Cancelled / RTO delivered → restock with `restock_sold` (the order was CONFIRMED, its stock committed). Today it calls `release_stock`, which subtracts `reserved` a second time and skews stock (the same bug `cancelOrder` already avoids). Fixes that for all orders.
6. **Abandoned-order sweep:** unaffected; COD orders are never PENDING. A test proves it.
7. **Order confirmation email:** shows "Cash on delivery: pay ₹X to the courier" for COD.

### Database (one SQL file, run by me, additive only)
- `orders.shiprocket_order_id text null`.
- No status constraints exist on these columns, so the new payment statuses (`COD_PENDING`, `COD_COLLECTED`, `REFUND_INITIATED`) need no schema change.

### Website
- Checkout: turn `FEATURE_COD` on. Show the COD option with "₹29 COD fee". Hide/disable it with the reason when the total is over ₹5,000. Order summary shows the fee line when COD is picked. Totals come from the server response, as now.
- Order placed page and My orders: "Cash on delivery · pay ₹X on delivery" vs "Paid online"; after cancel: "Refund started, 5–7 working days" for paid orders.
- Cancel button only while the order is cancellable (already the case); message for "already shipped".
- Constants for fee and limit live in one place shared with the backend values (`packages/shared-config`), and the server stays the authority.

### Admin
- Orders list shows payment method and the new payment statuses (labels only).

## Tests
- Backend unit tests (node:test, Supabase/Razorpay/Shiprocket mocked):
  COD under / at / over limit; fee added once; COD order CONFIRMED and never swept; Shiprocket payload COD vs Prepaid; cancel COD before pickup (Shiprocket cancel called, stock back, no refund); cancel prepaid (refund called once, status REFUND_INITIATED); refund API failure (order still cancelled, REFUND_PENDING); Shiprocket says already picked up (cancel refused, nothing changed); cancel twice (idempotent); webhook Delivered+COD → COD_COLLECTED; webhook cancel/RTO uses restock_sold.
- Web unit tests: COD option visibility over/under limit, fee line, totals.
- E2E (Playwright, API mocked as today): COD checkout → order placed page; cancel from My orders.
- Live check after merge: one real COD order on production to a real address of yours (Shiprocket COD), then cancel it before pickup; one ₹1 online order with Razorpay **test keys locally** cancelled → refund visible in the test dashboard.

## Your steps (no code)
1. Shiprocket dashboard: enable COD on your account/pickup location and switch on the COD WhatsApp/call verification add-on.
2. Shiprocket: set the COD remittance bank account.
3. Razorpay dashboard: nothing required (refunds are on by default).

## Out of scope / later
Returns (after the return policy is decided), admin-initiated cancel/refund buttons, GoKwik, partial refunds, refunds for consultations.

## Courier booking (changed 11 Dec 2026)
Our code now only creates the order in Shiprocket. Booking the courier (AWB + label) is done in Shiprocket: "Ship now" in the dashboard, or its auto-ship rules. This keeps test orders from becoming real pickups and lets the COD WhatsApp/call check run first. `SHIPROCKET_AUTO_SHIP=true` on Render restores automatic booking. The AWB still reaches our database through the Shiprocket webhook.
