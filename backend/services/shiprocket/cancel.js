// Cancels an order at Shiprocket before pickup. Kept separate so order code can
// call it (and tests can replace it) without building a ShiprocketService.
const ShiprocketService = require("./ShiprocketService");

function shiprocketConfigured() {
  return process.env.SHIPROCKET_ENABLED === "true"
    && !!(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);
}

/**
 * Returns { cancelled: true } or { skipped: reason }. Throws if Shiprocket
 * refuses (for example, the parcel has already been picked up).
 */
async function cancelShiprocketOrder(shiprocketOrderId) {
  if (!shiprocketOrderId) return { skipped: "no Shiprocket order id" };
  if (!shiprocketConfigured()) return { skipped: "Shiprocket not configured" };
  const sr = new ShiprocketService(process.env.SHIPROCKET_EMAIL, process.env.SHIPROCKET_PASSWORD);
  await sr.initialize();
  await sr.cancelOrder([shiprocketOrderId]);
  return { cancelled: true };
}

module.exports = { cancelShiprocketOrder, shiprocketConfigured };
