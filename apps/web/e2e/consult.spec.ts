import { test, expect } from '@playwright/test'
import { fakePayments, FAKE } from './support/fakePayments'

// Booking a consultation: astrologer list (real) -> pick two back-to-back slots
// -> review -> pay -> confirmed. Slot list, booking, Razorpay and verification
// are faked, so no real astrologer slot is held.
test('book two back-to-back slots with an astrologer', async ({ page }) => {
  const calls = await fakePayments(page)
  await page.goto('/consult')

  await page.getByRole('button', { name: /^Book a slot/ }).first().click()
  await expect(page.getByText('Pick a day')).toBeVisible()

  await page.getByText('Pick one or more times (IST)').waitFor()
  await page.getByRole('button', { name: /10:00/ }).first().click()
  await page.getByRole('button', { name: /10:30/ }).first().click()

  await page.getByRole('button', { name: /^Review 2 Slots/ }).click()
  await expect(page.getByText('Review before payment')).toBeVisible()
  await page.getByRole('button', { name: /^Proceed to Pay/ }).click()

  await expect(page.getByRole('button', { name: 'Done' })).toBeVisible()
  expect(calls.bookings).toHaveLength(1)
  expect(calls.bookings[0].slotStarts).toEqual(calls.fakeSlots.map(s => s.start))
  expect(calls.bookingVerifies[0]).toMatchObject({ razorpay_payment_id: FAKE.paymentId })
})
