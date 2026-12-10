// Saved delivery addresses: input validation and the row stored in `addresses`.
//
// The table already had columns for the label (address_type) and the split
// house / street / landmark fields, but the API ignored them, so the web app
// kept them in localStorage only. They are now saved and returned, together
// with is_default (infra/db/2026-12-10_addresses_is_default.sql).
//
// Older clients that send a single combined `address` line keep working.

const ADDRESS_TYPES = ["Home", "Office", "Other"];

const clean = (v) => (v === undefined || v === null ? "" : String(v).trim());

function normalizeType(v) {
  const t = clean(v).toLowerCase();
  return ADDRESS_TYPES.find((x) => x.toLowerCase() === t) || "Home";
}

// house, street and landmark joined the way the web app always displayed them.
function composeAddressLine({ house, street, landmark }) {
  return [house, street, landmark].map(clean).filter(Boolean).join(", ");
}

/**
 * Validates a create/update request and returns the columns to write.
 * @param {object} body  request body
 * @param {{ partial?: boolean }} opts  partial=true for PUT: only given fields are checked and written
 * @returns {{ errors: string[], row: object }}
 */
function buildAddressRow(body = {}, { partial = false } = {}) {
  const errors = [];
  const has = (k) => Object.prototype.hasOwnProperty.call(body, k) && body[k] !== undefined;
  const row = {};

  const name = clean(body.name ?? body.full_name);
  const phone = clean(body.phone).replace(/\D/g, "").slice(-10);
  const pincode = clean(body.pincode ?? body.pin);
  const house = clean(body.house);
  const street = clean(body.street);
  const landmark = clean(body.landmark);
  const address = clean(body.address) || composeAddressLine({ house, street, landmark });
  const city = clean(body.city);
  const state = clean(body.state);

  // On a partial update only the fields the client sent are checked and written.
  const want = (present) => !partial || present;

  if (want(has("name") || has("full_name"))) {
    if (!name) errors.push("Name is required");
    row.name = name;
    row.full_name = name;
  }
  if (want(has("phone"))) {
    if (!/^\d{10}$/.test(phone)) errors.push("Phone number must be exactly 10 digits");
    row.phone = phone;
  }
  if (want(has("pincode") || has("pin"))) {
    if (!/^\d{6}$/.test(pincode)) errors.push("Pincode must be exactly 6 digits");
    row.pincode = pincode;
    row.pin = pincode;
  }
  if (want(has("address") || has("house") || has("street") || has("landmark"))) {
    if (!address) errors.push("Address is required");
    row.address = address;
    row.line1 = address;
    if (has("house")) row.house = house;
    if (has("street")) row.street = street;
    if (has("landmark")) row.landmark = landmark;
  }
  if (want(has("city"))) {
    if (!city) errors.push("City is required");
    row.city = city;
  }
  if (want(has("state"))) {
    if (!state) errors.push("State is required");
    row.state = state;
  }
  if (has("email")) row.email = clean(body.email) || null;
  if (want(has("address_type"))) row.address_type = normalizeType(body.address_type);
  if (has("is_default")) row.is_default = body.is_default === true || body.is_default === "true";

  return { errors, row };
}

module.exports = { buildAddressRow, composeAddressLine, ADDRESS_TYPES };
