// Astrologer earnings settings, in one place. Changing a number here changes
// new earnings only; recorded rows keep the share they were created with.
// The Astrologer Partner Agreement (/astrologer-terms) states the same numbers.
module.exports = {
  /** Astrologer's share of the slot price the customer paid. Ishavya keeps the rest and pays the Razorpay fee. */
  ASTROLOGER_SHARE: 0.7,
  /** Commission on a product the astrologer recommended in chat. */
  PRODUCT_COMMISSION_RATE: 0.1,
  /** A purchase counts if made within this many days of the recommendation. */
  COMMISSION_WINDOW_DAYS: 7,
};
