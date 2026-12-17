# End-to-end tests (safety net)

These tests drive the real web app in Chrome against a **local** backend. They pin down how the
current app behaves, so the refactor (and later the UI swap) can be checked against them.

## Run
```bash
cd apps/web
pnpm test:e2e            # starts backend on :5050 and web on :5174 if they aren't running
```
Needs `backend/.env` (local only) with `ALLOW_MOCK_AUTH=true` and `OTP_FORCE_MOCK=true` (OTP `111111`).

## What is real and what is faked
| Real (production database, test customer `e2e.customer@example.com`) | Faked inside the test |
|---|---|
| Products, product pages, cart (server-side for signed-in users) | Razorpay checkout script |
| Login through the real screen (saved in `e2e/.auth/`, reused while valid) | `POST /api/orders`, `POST /api/payments/verify` |
| Saved addresses (add/edit/delete; leftovers named `E2E-…` are cleaned up) | Astrologer slot list, `POST /api/consult/bookings`, booking verify/release |
| Astrologer list | |

## Flows covered
- Signed-out visitors are redirected to login from `/profile` and `/checkout/*`
- Add to cart from a product page; the cart drawer shows the item
- Account page: add, edit, delete a saved address
- Checkout: cart -> delivery address -> online payment -> order confirmation
- Checkout: cash on delivery shows the ₹29 fee and confirms without Razorpay
- Consultation: pick two back-to-back slots -> review -> pay -> confirmed
- Astrologer sign-up: agency login (astrologer mode) -> 6-step wizard (topics and Partner Agreement required) -> status page. Uses the test astrologer `e2e.astrologer@example.com`; the mobile OTP and the final submit are faked, so it never has an application and is never shown to customers.
- The Astrologer Partner Agreement page

## Gaps found while writing them (fix in the new UI)
- Shipping and account address forms: labels are not linked to inputs (screen readers can't name them)
- Saved-address card: edit and delete are icon buttons with no accessible name
