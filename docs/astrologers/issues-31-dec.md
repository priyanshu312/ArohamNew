# Issues from 31 Dec 2026: causes and fix plan

Source: `ishavya issues temp 31 dec.pdf`. Checked against the code and the production database (read-only) on 31 Dec.

**Status (31 Dec):**
- **A1–A9, B1–B3 and the sign-up T&C (B4):** fixed in branch `fix/astrologer-go-live`.
- **C1–C6 and the checkout T&C:** fixed in branch `feat/consult-customer-fixes` (built on `fix/astrologer-go-live`). The checkout terms box is ticked by default; the astrologer Partner Agreement still has to be ticked.
- **Admin login:** handled separately.

Decisions (31 Dec): unrated astrologers show **"New"**; one weekly slot is enough to be listed and a fully booked astrologer stays listed (review later, in `docs/ui-migration/later.md`); the sign-up "Background description" is the bio; an email to the astrologer is enough when a customer restarts a chat; "Our Services" stays a todo.

---

## A. Astrologer go-live flow

### A1. Approved astrologers don't appear on the site, and are asked to "complete" a finished profile
**Cause (confirmed in production):**
1. The sign-up wizard never asks for a bio. `formData.bio` starts empty and no field sets it (`AstrologerOnboardingWizard.tsx:151, 427`), so every application has `bio = null`.
2. The site hides astrologers without a bio: `hasCompletedProfile` in `apps/web/src/features/consult/astrologers.ts:7` and `toAstrologerList` (line 39). The backend list (`consult.js:104`) doesn't check this, so the two disagree.
3. Admins approve with **Approve** in the dossier's Status tab, which only sets the status (`onboardingService.js:168`). The separate **Activate & go live** step (`activateApplication`, line 326), which copies the application to the live profile, was never used: `approved_at` is empty on every approved application.
4. The dashboard then shows "Complete your profile" (banner, and a pop-up driven by browser storage flags). The bio typed there goes to profile-change review, so the admin has to approve a second time. If the astrologer leaves the bio empty, the pop-up's save fills in a generic bio and submits it (`AstrologerDashboard.tsx:865`).

Right now: Dr. Vandana is live (her bio was approved later); **Acharya Reena Norton Mittal is approved but invisible** (no bio).

**Do we need this flow?** No. Proposed:
- Wizard asks for everything customers see, including the bio (minimum ~150 characters). The step 4 "Background description" box becomes the bio, so nobody types it twice.
- One **Approve** button in admin: copies the application to the live profile (bio, photo, name, title, experience, methods, topics, languages, fee), sets `approved_at`, records history and sends the approval email. The separate Activate tab goes.
- Profile-change review stays, but only for edits after approval.
- Remove the storage-driven pop-up and banner. The dashboard asks the server what's missing (see A2).

### A2. Approved astrologer with no slots
**Now:** they are listed. "Book a slot" opens "No open slots in the next two weeks". Dr. Vandana is in this state today (0 slots a week).

**Fix (as you suggested):**
- Server rule for "listed": application approved, not blocked, bio present, and **at least 1 slot in the weekly pattern**. It goes in one place (`isListable`, `backend/services/astrologerProfile.js:156`), used by the list, the slot picker and booking. The web filter goes, so web and server can't disagree.
- `GET /api/admin/onboarding/profile` returns `listing: { live, missing: ["bio" | "slots"] }`. The dashboard shows a checklist: "Approved ✓ → Add your weekly slots → You're live".
- Saving 0 slots is refused (dashboard and server). To stop taking bookings for a while, offer a **Pause bookings** switch instead of clearing slots (otherwise astrologers delete slots to take a break, then forget to add them back).
- Slots `weekly_slots` are a repeating weekly pattern, so "slots for next week" = at least one slot in the pattern.

### A3. Slot count next to the weekday looks like a date
`SlotAvailabilityPanel.tsx:146` shows "Mon 5": the 5 is the number of slots, but it reads like a date. **Fix:** show "Mon" with "5 slots" on a second line (or a small "5 slots" pill), and title the grid "Every Monday" so it's clearly a weekly pattern, not a date.

### A4. Profile can be saved without a bio, title, etc.
`useProfileEditor.ts:121` checks only name, methods, topics and languages. An empty bio, title or experience is silently skipped by the server (`normaliseReviewField`), and the fee is optional. **Fix, in both browser and server:**
- display name 2–60 characters
- title required, ≤ 80
- bio 150–1000 characters
- experience a whole number 0–80
- fee required, ₹100–₹1,00,000
- at least 1 method, 1 topic and 1 language
- Save is disabled when nothing has changed.

The server returns a clear error instead of skipping the field.

### A5. Fee shows empty in the dashboard although the astrologer set it
**Cause:** after **Save profile changes**, `PUT /api/admin/onboarding/profile` returns the live profile without `consultation_fee` when only reviewed fields changed (`astrologerOnboarding.js:249` selects only the review fields). The editor then copies that missing value into the fee box (`useProfileEditor.ts:154`), which goes blank. The database is right (Dr. Vandana: ₹500, what she asked for); a fresh page load shows it.

**Fix:**
- Include the fee, slots and status in that response.
- Only overwrite the fee box when the response has a fee.

Second, smaller bug: at sign-up the fee is copied to the profile with the error ignored (`astrologerOnboarding.js:196`). If that update ever fails, the requested fee is silently replaced by the ₹500 default. Check the error and fail the submit.

### A6. Per-minute fee and "online" status
Neither applies to slot booking. Hide them with feature flags (the repo's convention in `apps/web/src/config/features.ts`: nothing is deleted, one switch brings it back), rather than commenting code out:
- `FEATURE_PER_MINUTE = false`:
  - wizard step 3 rate field and its validation
  - pop-up and dashboard header "₹20/min"
  - admin Activate form
  - admin Live list price column
- `FEATURE_ONLINE_STATUS = false`:
  - card dot and "Online now / Book ahead" label
  - consult hero "online right now", "Online now" filter and pill
  - online-first sort
  - home "Astrologers online" heading (becomes "Our astrologers") and hero online count
  - dashboard ONLINE/OFFLINE toggle and the auto "go online"

Better replacement for the status label: "Next slot: Today, 6:30 PM", computed by the server from the weekly pattern.

### A7. Bio hard to see and edit
It's a small 4-row box with 12px text in the middle of the form (`ProfileSettingsTab.tsx:200`). **Fix:**
- Its own "About you" card at the top, 14–15px text, a box that grows with the text, and a character counter (150–1000).
- While a change waits for review, show "Live now" and "Waiting for review" one above the other.

### A8. Add "Past Life Regression" to methods
One line in `apps/web/src/config/astrologyServices.ts`. Note: the services decision was "astrology only"; this one is regression therapy, not astrology. Fine to add if you want it.

### A9. Email on acceptance and rejection
Nothing is sent today. Reuse `sendEmail` (`backend/services/notify.js`), the same as booking emails.
- **Approved:** "You're approved. Add your weekly slots to appear to customers", with a dashboard link.
- **Rejected:** includes the reason.

Needed alongside:
- **Rejection reason:** admin currently sends the fixed text "Hiring decision update" (`AstrologersPage.tsx:197`). Ask for a reason.
- **Send only on a real status change:** `fromStatus` is always "UNKNOWN" for real applications (`onboardingService.js:170`, it reads the in-memory demo list). Read the current status first, so a double click never sends two emails.

---

## B. Admin portal

### B1. Can't block or disable an astrologer
Blocking exists (lock icon in **Live Astrologers**), but that tab is **always empty**: its query sorts by `astrologers.created_at`, which doesn't exist (`astrologerService.js:48`, error confirmed in production). So block, unblock, delete and premium are all unreachable. The **Inactive** tab filters on application statuses nothing ever sets, so it's always empty too.

**Fix:**
- Sort by `updated_at` or name.
- A labelled **Block / Unblock** button with a reason, also on the Approved tab.
- Inactive lists blocked astrologers.
- Warn when the astrologer has upcoming paid bookings (refunds are by hand).
- A blocked astrologer's dashboard currently says "Application Rejected". Show "Your account is paused, contact support" instead.

### B2. Counts on tabs
A small `GET /api/admin/astrologers/summary` returns:
- applications waiting
- profile changes waiting
- contact attempts in the last 30 days
- approved, listed and blocked

Badges on the tabs, plus one on the sidebar's Astrologers item. Refresh after each approve or reject.

### B3. Photo differs between admin and site
Both come from the database, but from **two tables**:
- admin lists show the application photo (`astrologer_applications.profile_picture_url`)
- the site shows the live photo (`astrologers.avatar_url`)

They drifted when the 5 test profiles got sample photos on 11 Dec, and they'll drift after every approved photo change. **Fix:** admin lists show the live photo. The dossier shows both, labelled "At application" and "Live now".

### B4. T&C approval
Two problems (clarified 31 Dec):
- **Astrologer sign-up:** the Partner Agreement link opened `/astrologer-terms` in a new tab, which in-app browsers (WhatsApp, Instagram) often block, so "the T&C doesn't open". **Fixed:** the agreement opens in a pop-up inside the wizard; "I agree" ticks the box. The box stays unticked until they agree, so the consent means something. Errors now scroll into view.
- **Checkout:** the terms box isn't highlighted and the "accept the terms" message shows under the form, far from the pay button, so customers don't know why they can't go on. **Plan (next PR):** the box starts ticked (decided 31 Dec), and if unticked, the message shows next to the pay button and the page scrolls to the box.

---

## C. Customer site (overlaps the other chat's UI work: do after it merges)

### C1. Astrologer profile page; cards not clickable (consult and home)
There is no profile page. `AstroCard` has an `onProfile` prop, but neither page passes it, and the card itself isn't a link. The agency designed one (`design/agency-v2/astrologer.html`).

**Fix:**
- Route `/astrologers/:id`, using a new public `GET /api/consult/astrologers/:id` (listed astrologers only, 404 otherwise).
- Shows bio, methods, topics, languages, experience, fee, rating and the next open slots, with **Book a slot** opening the slot picker on the page.
- Photo and name on every card link to it, on both consult and home.

### C2. Customer with a booking still sees "Book a slot"
`useConsult` already has `bookingFor(astrologerId)`, but the cards don't use it. **Fix:** a card for an astrologer you've booked shows a small "Upcoming session" mark, and its main button changes with time:
- more than 30 minutes away → "Booked · Tue 6 Jan, 4:30 PM" (opens Your bookings)
- within 30 minutes → "Starts in 12:34" countdown
- slot running → "Chat now", or "Continue chat" if the chat is already open

"Book another slot" stays as a small secondary link. The same applies on home cards and the profile page. Account → Consultations already lists upcoming bookings; add the same countdown and a direct chat button there.

### C3. Restarted chat: no new notification; button doesn't say "Continue"
- The only notification is a WebSocket event to an open astrologer dashboard: no sound, no browser notification, no email. If the dashboard isn't open, the customer waits on "Connecting…" and nobody knows.
- If the customer closes the chat and reopens it while it's still waiting, the server returns the existing chat without notifying again (`consult.js:810`).
- "Your bookings" always says "Start chat", even when `chatOngoing` is true (`YourBookingsModal.tsx:71`).

**Fix:**
- Every time a chat goes to waiting (first start or restart), notify the astrologer again: WebSocket, a ring sound and browser notification on the dashboard, and an email at most once per 5 minutes per booking.
- The astrologer sees "Customer is waiting: Join chat" on a restarted chat (today a finished chat shows only "View chat history" until the list refreshes).
- The customer sees "Continue chat" when the chat is open.

### C4. Product in chat: show quantity in cart
`ConsultChatModal.tsx:113` (and `PastHistoryModal.tsx:64`) always show "Add to cart". **Fix:** once in the cart, show a − 1 + stepper using the cart's `items` and `updateQty`, plus "View cart". Show "Sold out" when stock is 0.

### C5. Is the astrologer's product list our live inventory?
Yes:
- The dashboard reads active products straight from the `products` table.
- The customer's chat looks the product up in the same live list by slug.

Two gaps:
- sold-out products (stock 0) can be recommended
- a product deactivated later silently disappears from old chats

Fix: grey out sold-out items in the astrologer's list, and show "No longer available" in the chat.

### C6. Ratings
**Now:**
- Every astrologer shows **5.0★**: a database default (`astrologers.rating` defaults to 5).
- There are no astrologer reviews (0 rows) and no way to leave one; the plan in `docs/reviews/astrologer-reviews-plan.md` is parked.
- The consult hero's "average rating" and the admin list repeat the fake 5.0.

**Recommendation:**
- Set the default to empty, clear the existing 5.0s, and show **"New"** instead of "NA". "New" is the common convention and reads as normal; "NA" reads like an error.
- Show the rating without the count, as you suggest, but only once an astrologer has at least 3 reviews, so one early review can't define them.
- Real ratings start when the reviews plan ships. Until then everyone shows "New", and "Highest rated" sort and the hero average are hidden.

---

## D. Todo
- **Our Services section:** added to `docs/ui-migration/later.md` (scope to be defined).

---

## Suggested order (one PR each)
1. **Admin login:** handled separately.
2. **Go-live flow (A1–A9):** backend, wizard and astrologer dashboard. No overlap with the other chat's files. About 2 days.
3. **Admin (B1–B3):** admin only. About 1 day.
4. **Customer site (C1–C6):** after the other chat's UI branch merges, since it touches `ConsultPage.tsx`, the cards and the home page. About 2–3 days; the profile page is most of it.

Data fixes, applied when PR 2 merges:
- Reena needs a bio before she can appear.
- Astrologers with 0 slots (Dr. Vandana) disappear until they add slots. The "add your slots" email goes only with new approvals, so tell the astrologers already approved by hand.

## Questions (answered 31 Dec)
1. **T&C:** the sign-up agreement link doesn't open, and checkout doesn't show why it won't go on (see B4). Tick the checkout box by default.
2. **Ratings:** "New".
3. **Listing rule:** one slot a week is enough for now; a fully booked astrologer stays listed. Review later.
4. **Wizard bio:** yes, "Background description" becomes the bio.
5. **Restart notification:** email is enough for now.
6. **"Our Services":** todo only.
