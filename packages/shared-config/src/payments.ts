// Cash-on-delivery rules as the website shows them. The backend has the same
// defaults (backend/config/payments.js) and is the authority: it adds the fee
// and enforces the limit, so a mismatch can only mean a refused order, never a
// wrong charge.

/** COD fee in rupees, added after any coupon. */
export const COD_FEE_RUPEES = 29;

/** Largest order total (after coupon, before the fee) allowed on COD, in rupees. */
export const COD_MAX_RUPEES = 5000;

export const codAllowedFor = (totalRupees: number) => totalRupees <= COD_MAX_RUPEES;
