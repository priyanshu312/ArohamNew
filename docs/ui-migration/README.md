# UI Migration: agency design (`ui-softone`) → `apps/web`

Scope: user-facing pages only. The astrologer dashboard and the admin panel are out of scope.
Brand: **Ishavya**.
Launch model: **slot booking**, paid directly at booking. No live per-minute chat or call, no wallet, no pujas, no kits.

## Page mapping

| Agency page | Current page / component | Notes |
|---|---|---|
| `index.html` | `pages/HomePage.tsx` | |
| `shop.html` | `pages/ShopPage.tsx` | |
| `product.html` | `pages/ProductDetailPage.tsx` | |
| `cart.html` | `components/cart/CartSidebar.tsx` | **Decided:** use the full-page cart from the design. |
| `checkout.html` | `pages/ShippingPage.tsx` + `PaymentPage.tsx` + `ConfirmationPage.tsx` | **Decided:** use the one-page checkout from the design. |
| `login.html` | `components/auth/AuthPage.tsx` | |
| `account.html` | `pages/ProfilePage.tsx` | Addresses, orders and bookings. |
| `consult.html`, `astrologers.html`, `astrologer.html` | `pages/ConsultPage.tsx`, `components/consult/AstrologerCard.tsx` | Replace "₹/min · Call/Chat now" with **Book a slot**. |
| `chat.html` | `components/consult/ConsultChatModal.tsx` | Remove the per-minute timer and recharge prompts. |
| `blog.html` | `pages/BlogPage.tsx` | |
| `article.html` | — | New. Needed only if blog posts get their own pages. |
| `contact.html` | `pages/ContactUsPage.tsx` | |
| `privacy.html`, `terms.html` | `PrivacyPolicyPage`, `TermsOfServicePage` | |
| `refund.html`, `shipping.html` | `ReturnPolicyPage`, `ShippingPolicyPage` | |
| `404.html` | `pages/NotFoundPage.tsx` | |
| `about.html`, `disclaimer.html` | — | New static pages; they need no backend. |

## Not for first launch (designed for future use)
`wallet.html`, `call.html`, `pujas.html`, `puja.html`, `kits.html`, `join.html`, `store.html`

## Current user-facing UI with no agency design yet: keep the old UI and ask the agency for these
- Wishlist (`pages/WishlistPage.tsx`)
- FAQ (`pages/FAQPage.tsx`)
- Track order (`pages/TrackOrderPage.tsx`)
- Slot booking flow (`components/consult/BookSlotModal.tsx`)
- Your bookings / past history (`YourBookingsModal.tsx`, `PastHistoryModal.tsx`)

## Rules
- Do not ship the agency's `js/site.js` or `js/data.js`. They use mock data and a localStorage cart and login. Use the `@nakshra/*` hooks instead.
- Keep the router, the URLs and `ProtectedRoute` unchanged.
- Before restyling a page, move its data and actions into a hook (for example `useCheckout`, `useAddresses`, `useConsultBooking`). Then build the new JSX on top of that hook.
