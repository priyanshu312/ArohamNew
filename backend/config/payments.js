// Cash-on-delivery rules. Amounts are in paise, as everywhere in the backend.
// Both can be changed on Render (COD_FEE_PAISE / COD_MAX_PAISE) without a code
// change. The website shows the same defaults (packages/shared-config/src/payments.ts)
// but the server decides: the fee is added here and the limit is enforced here.
const num = (v, fallback) => {
  const n = Number(v);
  return v !== undefined && v !== "" && Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
};

/** COD fee added to an order paid on delivery (default ₹29). */
const codFeePaise = () => num(process.env.COD_FEE_PAISE, 2900);

/** Largest order (after any coupon, before the fee) allowed on COD (default ₹5,000). */
const codMaxPaise = () => num(process.env.COD_MAX_PAISE, 500000);

module.exports = { codFeePaise, codMaxPaise };
