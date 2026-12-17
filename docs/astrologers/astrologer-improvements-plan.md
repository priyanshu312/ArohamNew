# Astrologer improvements plan

Status: **Approved 17 Dec 2026.** Split basis confirmed: 70% of the price paid; Ishavya pays the Razorpay fee.

Progress: PR 0 live (17 Dec) · PR 1 live (#39) · PR 2 live (#40, chat safety) · PR 3 live (earnings; migration `infra/db/2026-12-17_astrologer_earnings.sql` applied) · PR 4 to do.

PR 3 notes from building it:
- The old slot-earnings code never saved anything (it wrote the booking ID into `session_id`, which only accepts chat IDs, and the error was swallowed). Earnings now use a `slot_booking_id` column, unique per booking.
- A consultation is earned when the paid slot ends, the same rule the old earnings page used. Chats without a paid booking earn nothing (live chat has no payment).
- `kind` on `astrologer_transactions` was dropped from the design: commissions have their own table.

Five pull requests, in this order. Each one is merged only when unit tests, end-to-end tests, lint, build and CI all pass, and merging puts it live (Vercel and Render deploy `main`). Database changes are additive only (new tables, new columns, one trigger) and are applied to production just before the PR that needs them merges.

---

## Decisions already made

| Topic | Decision |
|---|---|
| Sign-up flow | Agency login page → our existing 6-step onboarding wizard. No separate astrologer login page. |
| Consultation split | Astrologer 70%, Ishavya 30%. |
| Split basis | 70% of the price the customer paid, minus any GST Ishavya charges (none today: Ishavya has no GST number on the site). Ishavya pays the Razorpay fee (~2%) out of its 30%. Confirmed. |
| Payouts | Weekly, every Monday, paid by hand from the bank. Automatic payouts (RazorpayX) later. |
| Product commission | 10% of what the customer paid for the recommended product (after coupon, without shipping and COD fee), if bought within 7 days of the recommendation. Payable once delivered. Reversed if the order is cancelled. |
| Off-platform contact | Contact details hidden automatically in chat, attempts counted per astrologer. Warnings first, then suspension, then ban (decided by you, by hand). |
| Profile changes | Photo, display name, bio, title, experience, methods, topics and languages need admin approval. Fee, slots, working hours and online status change instantly. |
| Services | Astrology only. New methods and a new topics list, chosen in the wizard. |
| Notifications | Email now (astrologer and customer). WhatsApp later. |

---

## PR 0 — Urgent security fix: astrologers' ID and bank numbers are public

**Found while reading the code.** `GET /api/admin/desk/onboarding/applications/:id` has no login check. Anyone with an astrologer's ID (shown publicly on the consult page) gets the full application: **Aadhaar, PAN, bank account and IFSC unmasked**, plus mobile and email. I confirmed this on production: 2 of the 5 listed profiles return full Aadhaar, PAN and bank numbers. `POST /api/admin/desk/onboarding/applications` also has no login check, so anyone can create fake applications.

Fix (`admin/server/routes/onboardingRoutes.js`):
1. Add `requireAdminAuth` to `GET /applications/:id`. The admin portal already sends the admin login with this call, so it keeps working.
2. Remove the desk's `POST /applications`. Nothing uses it: astrologers submit through `POST /api/admin/onboarding/applications`, which checks their login.
3. Test: no login → 401, admin login → 200, astrologer's own submit still works.
4. After deploy: repeat the production check and confirm every ID returns 401.

**Your part:** if the Aadhaar, PAN or bank numbers on those 2 test profiles belong to real people (for example the intern or Manish), tell them, since anyone could have read them.

---

## PR 1 — Onboarding, services, photos, profile approval, partner agreement

### 1.1 Sign-up flow (end to end)
`Join as an astrologer` (footer) → `/auth?role=astrologer&tab=signup` (agency page, email code) → `/astrologer` → 6-step wizard → status page → admin approves and activates in the admin portal → astrologer dashboard.

- Any logged-out visit to `/astrologer` goes to the agency login page, with the astrologer toggle on.
- New end-to-end test (Playwright, API calls faked): astrologer toggle → code → wizard step 1 appears; submitted application → status page; approved and live → dashboard.
- One real run on production with a test email (`astro-test@ishavya.com`, an alias of your Zoho mailbox): sign up, complete the wizard, approve in admin, check the dashboard, then delete the test account.

### 1.2 Methods and topics
One shared list file (`apps/web/src/config/astrologyServices.ts`) used by the wizard and the dashboard profile settings.

- **Methods** (existing 12 + new): Vedic Kundali, Kundli Matching (Gun Milan), KP Astrology, Prashna Shastra, Nadi Jyotish, Jaimini Astrology, Varshphal, Lal Kitab, Western Astrology, Medical Astrology, Numerology, Name Numerology, Loshu Grid, Tarot Reading, Palmistry, Face Reading, Vastu Shastra, Gemology, Muhurat & Puja.
- **Topics** (new): Marriage, Love & Relationships, Career & Job, Business & Finance, Health, Education, Child & Family, Foreign Travel & Settlement, Legal Matters.
- Chosen in wizard step 3 (at least 1 method and 1 topic). Stored in `astrologers.specialties` (methods) and a new `astrologers.topics` column, plus a new `topics` column on applications.
- Customers see them wherever the current cards show specialties. A topic filter on the consult page waits for the agency's design.

### 1.3 Photos as files, not text
- Wizard step 5 and dashboard photo changes upload the image as a file to a new public Storage bucket `astrologer-photos`; only the link is saved. Same method as the admin product photos fix (`storeImage`).
- The profile endpoint stops accepting 200,000-character text images.
- Existing text photos on astrologer profiles and applications move to Storage (backup table first).

### 1.4 Approval before profile changes go live
- New table `astrologer_profile_changes`: astrologer, field, old value, new value, status (pending / approved / rejected), reason, times, reviewing admin.
- `PUT /api/admin/onboarding/profile`: photo, display name, bio, title, experience, methods, topics and languages go to **pending**; the old value stays live until approved. A newer change replaces an older pending one for the same field. Fee, slots, working hours and online status save instantly, as today.
- Astrologer dashboard: "Waiting for review" next to each pending field, and the rejection reason if rejected.
- Admin portal, Astrologers page: new "Profile changes" list with old vs new (photo side by side), Approve and Reject (reason required). Approve copies the value to the live profile.
- Display name becomes editable from the dashboard (it isn't today), with approval.

### 1.5 Astrologer Partner Agreement
- New page `/astrologer-terms`, same style as the existing Terms page. Contents:
  - 70/30 split, with the basis
  - 10% product commission rules
  - weekly payouts
  - no contact or payment outside Ishavya, with the warning → suspension → ban steps
  - profile and photo standards
  - the astrologer handles their own income tax and GST; Ishavya deducts tax at source where the law requires
  - Ishavya can change terms with notice
- Wizard step 6: a second required checkbox, "I have read and agree to the Astrologer Partner Agreement" (link opens the page). Saved in the existing `agreement_*` columns with the time, plus a new `agreement_version` column (`2026-12`).
- **I write the text as a draft. Have a lawyer read it before launch** (added to later.md).

### 1.6 Grey out what doesn't work yet
Every dashboard button or tab that doesn't do anything real yet is greyed out with "Coming soon" (one feature switch per item, not deleted). For example, "Withdraw Payout" only shows a popup claiming a withdrawal started; nothing happens. Next to it: "Payouts are sent to your bank account every Monday."

---

## PR 2 — Chat safety

### 2.1 Warning banner
Shown at the top of the chat for customers and astrologers: "For your safety, keep your consultation on Ishavya. Don't share phone numbers, email or social media. Help and refunds only cover consultations on Ishavya."

### 2.2 Hide contact details automatically
A database trigger on `chat_messages` (before insert) replaces contact details with `[hidden by Ishavya]`. It sits in the database because astrologers' messages are saved straight from the browser, and customers' through the backend; the trigger covers both, and the chat shows the hidden version in real time.

- **Hidden:**
  - Indian mobile numbers: optional +91 or 0, 10 digits starting 6–9, with spaces or dashes allowed between groups
  - any run of 10 or more digits
  - email addresses
  - UPI IDs (`name@okhdfc`, `@ybl`, `@paytm` and similar)
  - links to WhatsApp (`wa.me`), Telegram (`t.me`), Instagram and Facebook
- **Counted but not hidden:** the words WhatsApp, Telegram, Instagram, "call me", "my number".
- **Must not be hidden** (tested): birth dates (`12/05/1990`, `12-05-1990`), birth times (`10:30`), coordinates (`28.6139, 77.2090`), prices (`₹1100`), degrees (`15°`), house numbers.
- **Also hidden** (added while building): `@handles`, so Instagram-style handles can't be shared either.
- **Limits:** numbers spelled out in words ("nine eight seven…") and numbers inside images are not caught. That's what the agreement and warnings cover.

### 2.3 Attempts per astrologer
- New table `chat_contact_flags` (message, session, sender, astrologer, what was found, time).
- Admin portal, Astrologers page: "Contact attempts" count per astrologer (last 30 days and total), with the hidden messages to review.
- Warn, suspend or ban by hand: suspend uses the existing status switch in admin.
- Customers' messages are hidden too, but only astrologers get counted.

---

## PR 3 — Earnings: 70% split, product commission, weekly payouts

### 3.1 Settings in one place
`backend/config/earnings.js`:
- `ASTROLOGER_SHARE = 0.70`
- `PRODUCT_COMMISSION_RATE = 0.10`
- `COMMISSION_WINDOW_DAYS = 7`

### 3.2 Consultation earnings at 70%
- `backend/routes/consult.js` (session end): the astrologer's earning becomes 70% of the slot price paid. Today it records 100%.
- New columns on `astrologer_transactions`: `kind` (consultation / product_commission), `gross_amount`, `share_percent`, `payout_id`.
- Existing rows (all test data) stay as they are.

### 3.3 Product commission
- New table `astrologer_commissions`: astrologer, order, order item, product, chat message, base amount, rate, amount, status (pending / payable / reversed / paid), payout, times.
- **Created when an order is placed** (`orderService`). For each item, find the latest recommendation of that product to this customer by an astrologer in chat, within 7 days. If found, record 10%.
  - **Base:** item price × quantity, minus that item's share of the coupon discount. No shipping or COD fee.
  - **No commission when:** the buyer is the astrologer, or the product wasn't the one recommended.
- **Status follows the order**, through a database trigger on `orders.status`, so every path is covered (customer cancel, Shiprocket webhook, failed payment):
  - delivered → payable
  - cancelled, payment failed or refunded → reversed
- No return window: returns aren't supported, so delivered means payable. If returns come later, a hold period gets added (in later.md).

### 3.4 Astrologer dashboard
- The earnings list shows both kinds, for example "Consultation: ₹700 (70% of ₹1,000)" and "Product commission: ₹120 (10% of ₹1,200)", each with a status: waiting for delivery, payable, paid or reversed.
- Totals: "Payable next Monday" and "Paid so far".

### 3.5 Weekly payouts (by hand)
- Admin portal, new **Payouts** page: for each astrologer, the amount payable up to last Sunday 23:59 (finished consultations plus delivered-product commissions not yet paid), their bank details, and the items behind it.
- **Mark as paid**: you enter the bank reference (UTR). This creates an `astrologer_payouts` row and marks those items paid, so they never get paid twice.
- **Tax deducted at source:** not taken out automatically. A CA should confirm when it applies (later.md).

---

## PR 4 — Booking emails

- When a slot booking is confirmed (`confirmSlotBooking`, only on the actual change to confirmed, so a booking never sends twice even though both the browser and Razorpay confirm it), send 2 emails through ZeptoMail from `no-reply@ishavya.com`:
  - **Customer:** astrologer's name, date and time in IST, amount paid, how to join (open ishavya.com → Account → My consultations at the booked time).
  - **Astrologer:** customer's first name, date and time in IST, link to the dashboard.
- Emails are sent in the background; if one fails it's logged and the booking is unaffected.
- **No cancellation emails:** nobody can cancel a slot booking today, so there's nothing to send. Cancelling and rescheduling bookings goes in later.md.
- Tests: the emails go out once on confirmation, and not again on a repeat confirmation.

---

## Additions to later.md
- WhatsApp booking notifications (AiSensy, Interakt or Gupshup; needs Meta business verification and approved templates).
- Automatic weekly payouts with RazorpayX.
- Rules for astrologer fees (minimum, maximum, changes needing approval).
- CA review: when Ishavya must deduct tax at source (0.1% e-commerce TDS, 5% without PAN) and charge GST on consultations and commissions.
- Lawyer review of the Astrologer Partner Agreement.
- If returns are added: hold product commissions until the return window ends.
- Booking cancel and reschedule, with emails.
- Topic filter on the consult page (agency design).
- Catch numbers written as words in chat.

## Rough effort
PR 0: about 1 hour. PR 1: about 2 days. PR 2: about 1 day. PR 3: about 1.5 days. PR 4: about half a day.
