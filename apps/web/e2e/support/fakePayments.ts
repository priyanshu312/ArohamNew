import type { Page } from '@playwright/test'

// Replaces Razorpay and the backend's payment endpoints for one page, so the
// frontend flow runs end to end without real money or a real slot hold.
// Everything else (products, cart, addresses, auth, slot lists) stays real.
export const FAKE = {
  orderId: 'e2e-order-0001',
  bookingId: 'e2e-booking-0001',
  rzpOrderId: 'order_e2e_fake',
  paymentId: 'pay_e2e_fake',
}

const FAKE_RAZORPAY_JS = `
  window.Razorpay = function (options) {
    this.options = options;
    this.on = function () {};
    this.open = function () {
      var o = this.options;
      setTimeout(function () {
        o.handler({
          razorpay_order_id: o.order_id || '${FAKE.rzpOrderId}',
          razorpay_payment_id: '${FAKE.paymentId}',
          razorpay_signature: 'e2e_signature',
        });
      }, 50);
    };
  };
`

export type PaymentCalls = { orders: any[]; verifies: any[]; bookings: any[]; bookingVerifies: any[]; fakeSlots: { start: string; end: string }[] }

export async function fakePayments(page: Page): Promise<PaymentCalls> {
  const calls: PaymentCalls = { orders: [], verifies: [], bookings: [], bookingVerifies: [], fakeSlots: [] }

  await page.route('https://checkout.razorpay.com/v1/checkout.js', route =>
    route.fulfill({ contentType: 'application/javascript', body: FAKE_RAZORPAY_JS }))

  // Product checkout
  await page.route(/\/api\/orders$/, async route => {
    if (route.request().method() !== 'POST') return route.fallback()
    const body = route.request().postDataJSON()
    calls.orders.push(body)
    await route.fulfill({ json: { orderId: FAKE.orderId, razorpayOrderId: FAKE.rzpOrderId, keyId: 'rzp_test_e2e', amount: 100 } })
  })
  await page.route(/\/api\/payments\/verify$/, async route => {
    calls.verifies.push(route.request().postDataJSON())
    await route.fulfill({ json: { success: true, verified: true } })
  })

  // Consultation slot booking. The slot list is faked too, so the test does not
  // depend on a real astrologer's calendar: two back-to-back slots tomorrow,
  // 10:00 and 10:30 IST.
  const tomorrow = new Date(Date.now() + 24 * 3600_000)
  const day = tomorrow.toISOString().slice(0, 10)
  const at = (hhmm: string) => new Date(`${day}T${hhmm}:00+05:30`).toISOString()
  calls.fakeSlots = [
    { start: at('10:00'), end: at('10:30') },
    { start: at('10:30'), end: at('11:00') },
  ]
  await page.route(/\/api\/consult\/astrologers\/[^/]+\/slots/, route =>
    route.fulfill({ json: { slots: calls.fakeSlots, fee: 1 } }))

  await page.route(/\/api\/consult\/bookings$/, async route => {
    if (route.request().method() !== 'POST') return route.fallback()
    const body = route.request().postDataJSON()
    calls.bookings.push(body)
    const slots = (body.slotStarts || []).map((start: string) => ({
      start, end: new Date(new Date(start).getTime() + 30 * 60_000).toISOString(),
    }))
    await route.fulfill({ json: {
      bookingId: FAKE.bookingId, razorpayOrderId: FAKE.rzpOrderId, keyId: 'rzp_test_e2e',
      amount: 100, slots, slotStart: slots[0]?.start, slotEnd: slots[slots.length - 1]?.end,
    } })
  })
  await page.route(/\/api\/consult\/bookings\/[^/]+\/verify$/, async route => {
    calls.bookingVerifies.push(route.request().postDataJSON())
    await route.fulfill({ json: { success: true, status: 'CONFIRMED' } })
  })
  await page.route(/\/api\/consult\/bookings\/[^/]+\/release$/, route => route.fulfill({ json: { released: true } }))

  return calls
}
