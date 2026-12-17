// Booking confirmation emails: what the customer and astrologer receive.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const file = path.join(__dirname, "../config/supabase.js");
require.cache[file] = { id: file, filename: file, loaded: true, exports: {} };
const { bookingEmailContent, describeSlots } = require("../services/bookingEmails");

// Friday 18 Dec 2026, 10:00 and 10:30 IST.
const slot = (iso, amount = 50000) => ({ slot_start: iso, amount, user_id: "u", astrologer_id: "a" });
const ONE = [slot("2026-12-18T04:30:00Z")];
const TWO = [slot("2026-12-18T05:00:00Z"), slot("2026-12-18T04:30:00Z")];

test("times are in IST and cover back-to-back slots", () => {
  assert.equal(describeSlots(ONE), "Friday, 18 December 2026, 10:00 am – 10:30 am IST");
  assert.equal(describeSlots(TWO), "Friday, 18 December 2026, 10:00 am – 11:00 am IST");
});

test("the customer gets the astrologer, time, amount and how to join", () => {
  const { customer } = bookingEmailContent({ bookings: TWO, customerName: "Asha Verma", astrologerName: "Kavita Chatterjee" });
  assert.equal(customer.subject, "Your consultation with Kavita Chatterjee is booked");
  for (const part of ["Namaste Asha", "10:00 am – 11:00 am IST", "2 slots of 30 minutes", "₹1,000", "/consult?bookings=1"]) {
    assert.ok(customer.text.includes(part), part);
  }
  assert.ok(customer.html.includes("View my booking"));
});

test("the astrologer gets the customer's first name only, the time and the dashboard link", () => {
  const { astrologer } = bookingEmailContent({ bookings: ONE, customerName: "Asha Verma", astrologerName: "Kavita Chatterjee" });
  assert.equal(astrologer.subject, "New booking: Friday, 18 December 2026, 10:00 am – 10:30 am IST");
  assert.ok(astrologer.text.includes("Asha has booked"));
  assert.ok(!astrologer.text.includes("Verma"));
  assert.ok(!astrologer.text.includes("₹"));
  assert.ok(astrologer.text.includes("/astrologer"));
});

test("names are escaped in the HTML", () => {
  const { customer, astrologer } = bookingEmailContent({ bookings: ONE, customerName: "<b>x</b>", astrologerName: "A & B" });
  assert.ok(customer.html.includes("A &amp; B"));
  assert.ok(!astrologer.html.includes("<b>x</b>"));
});
