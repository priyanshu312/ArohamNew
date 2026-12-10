# Ishavya: design requests for first launch

**How consultations work at launch:** users book a consultation in advance as one or more **30-minute slots** and pay at the time of booking. At the booked time they chat with the astrologer by text.
Not part of launch: per-minute billing, wallet and recharge, live calls, pujas and kits. **Please keep those designs for later. Don't delete them.**
We will adapt the consultation chat page (`chat.html`) ourselves.

**Format:** HTML, using the same `site.css` and the same class names as now. HTML is fine; we don't need React or JSX.

---

## A. New pages

1. **Slot booking flow**, opened from "Book a slot" on an astrologer card or profile page.
   - Choose a date, then choose one or more 30-minute time slots. Show which slots are free and which are taken. Two back-to-back slots show as one longer session (for example, 10:00 and 10:30 become 10:00–11:00).
   - A summary showing the astrologer, the time and the total price, with a **Pay** button.
   - Users who aren't logged in are asked to log in before they pay.
   - A booking confirmation screen.
2. **My bookings**
   - Upcoming sessions: astrologer, date and time, and a countdown. A **Start chat** button becomes active close to the session time.
   - Past sessions, each with an option to view the chat.
3. **Wishlist** page.
4. **FAQ** page.
5. **Track order** page: the user enters an order ID and sees a status timeline.
6. **Account** page with these sections:
   - Profile: name, email, phone, city.
   - Addresses: list, add, edit, delete.
   - Orders: list, plus an order detail view with status and tracking.
   - My bookings (item 2).
7. **Order placed** and **payment failed** screens.

## B. Changes to existing designs

- **Header, footer and home page:** remove links to Wallet, Recharge, Book a Puja, Kits and Call for launch.
- **Consult, astrologers list and astrologer profile:**
  - Show the price per 30-minute session instead of "₹/min".
  - Use **Book a slot** as the button instead of "Call" or "Chat now".
  - Replace "Online now" with "Next available: Today, 6:30 PM".
- **Login:** we sign users in with an **email OTP**, not a mobile number. Please design the email field and the code-entry screen.
- **Cart:** add a coupon code field that shows when a code is applied, removed or invalid.
- **Checkout (one page):**
  - A login prompt if the user isn't logged in.
  - Choose a saved address or add a new one.
  - Estimated delivery date, shown once the user enters a PIN code.
  - Coupon.
  - Payment method: **Pay online** or **Cash on delivery**.
  - Order summary.
- **Product page:** variant selector (for example, size or weight), image gallery, customer reviews with a "Write a review" option, and a PIN-code delivery check.

## C. Loading, empty and error states
These can go on a single `states.html` page.

- **Loading:** placeholders for the product grid, the product page, the astrologer list and the account page.
- **Empty:** cart, wishlist, orders, bookings, search with no results.
- **Errors:**
  - general "something went wrong" or no internet
  - payment failed
  - slot just got booked by someone else
  - invalid coupon
  - out of stock
  - wrong or expired OTP
- **Small confirmation messages:** "Added to cart", "Saved to wishlist", "Address saved".
