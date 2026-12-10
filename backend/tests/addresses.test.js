// Unit tests for saved-address validation (services/addressService.js).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { buildAddressRow, composeAddressLine } = require("../services/addressService");

const full = {
  name: "Asha Rao", phone: "+91 98765 43210", pincode: "560001",
  house: "B-402", street: "MG Road", landmark: "Near Metro",
  city: "Bengaluru", state: "Karnataka", address_type: "office", is_default: true,
};

test("a full new address is accepted and the combined line is built", () => {
  const { errors, row } = buildAddressRow(full);
  assert.deepEqual(errors, []);
  assert.equal(row.address, "B-402, MG Road, Near Metro");
  assert.equal(row.phone, "9876543210");
  assert.equal(row.address_type, "Office");
  assert.equal(row.is_default, true);
  assert.equal(row.house, "B-402");
});

test("older clients that send one address line still work", () => {
  const { errors, row } = buildAddressRow({ name: "A", phone: "9876543210", pincode: "110001", address: "12 Lane", city: "Delhi", state: "Delhi" });
  assert.deepEqual(errors, []);
  assert.equal(row.address, "12 Lane");
  assert.equal(row.address_type, "Home");
  assert.equal("is_default" in row, false);
});

test("missing or malformed fields are reported", () => {
  const { errors } = buildAddressRow({ name: "", phone: "123", pincode: "12", city: "", state: "" });
  assert.ok(errors.includes("Name is required"));
  assert.ok(errors.includes("Phone number must be exactly 10 digits"));
  assert.ok(errors.includes("Pincode must be exactly 6 digits"));
  assert.ok(errors.includes("Address is required"));
  assert.ok(errors.includes("City is required"));
  assert.ok(errors.includes("State is required"));
});

test("a partial update only checks and writes the fields sent", () => {
  const { errors, row } = buildAddressRow({ is_default: true }, { partial: true });
  assert.deepEqual(errors, []);
  assert.deepEqual(row, { is_default: true });
  const bad = buildAddressRow({ phone: "12" }, { partial: true });
  assert.deepEqual(bad.errors, ["Phone number must be exactly 10 digits"]);
});

test("composeAddressLine skips empty parts", () => {
  assert.equal(composeAddressLine({ house: "1", street: "", landmark: " Park " }), "1, Park");
});
