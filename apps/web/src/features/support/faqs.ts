// Common questions, by topic. Shared by the contact page and /faq. Answers
// describe what Ishavya does at launch: slot bookings (no per-minute calls or
// wallet), free shipping, and the current return policy.
export type FaqTopic = "consult" | "orders" | "products" | "account";

export const FAQ_TOPICS: { id: FaqTopic; label: string }[] = [
  { id: "consult", label: "Consultations" },
  { id: "orders", label: "Orders" },
  { id: "products", label: "Products" },
  { id: "account", label: "Account" },
];

export interface Faq { q: string; a: string; link?: { to: string; label: string } }

export const FAQS: Record<FaqTopic, Faq[]> = {
  consult: [
    { q: "How does booking a consultation work?", a: "Pick an astrologer, choose a free 30-minute slot and pay for it. At your slot time, open the chat from Consult or My account and talk to your astrologer.", link: { to: "/consult", label: "Find an astrologer" } },
    { q: "What if I miss my slot?", a: "The chat stays open only for the slot you booked. If something went wrong on our side, write to us and we will help you rebook." },
    { q: "Is my consultation private?", a: "Yes. Your chat is between you and your astrologer, and your birth details are shared only with the astrologer you book." },
  ],
  orders: [
    { q: "How long does shipping take?", a: "Orders are dispatched within 24–48 hours and usually arrive in 3–5 business days across India. Shipping is free on every order, and the product page shows the estimated date for your pincode.", link: { to: "/track", label: "Track an order" } },
    { q: "Can I cancel my order?", a: "Yes, from My account → Orders, until it ships. If you paid online, the refund goes back to your original payment method in 5–7 working days.", link: { to: "/profile?tab=orders", label: "My orders" } },
    { q: "What is the return policy?", a: "We offer a 7-day return if you are not completely satisfied with your item. If something arrives damaged, tell us within 48 hours.", link: { to: "/returns", label: "Full policy" } },
  ],
  products: [
    { q: "Are your products authentic and energised?", a: "Yes. Every product goes through 108 mantra chanting rounds by Vedic pandits before dispatch, and our stones and Rudraksha are lab-tested." },
    { q: "Are your bracelets and pendants made with real stones?", a: "Yes. Our jewellery is made with original stones, lab-tested and energised before it ships." },
    { q: "Are Rudraksha beads energised?", a: "Yes. Every Rudraksha bead is lab-tested and mantra-energised." },
  ],
  account: [
    { q: "How do I log in?", a: "With your email. We send a one-time code, so there is no password to remember.", link: { to: "/auth", label: "Log in" } },
    { q: "Where are my saved addresses?", a: "In My account → Addresses. You can add, edit, delete and choose your default address there.", link: { to: "/profile?tab=addresses", label: "My addresses" } },
    { q: "How do I delete my data?", a: "Send us a message from this page and we will erase it within 30 days." },
  ],
};
