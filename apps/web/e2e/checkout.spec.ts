import { test, expect } from '@playwright/test'
import { openCheapestProduct, cartButton, clearCart } from './support/shop'
import { inputBeforeLabel } from './support/form'
import { fakePayments, FAKE } from './support/fakePayments'
import { deleteE2EAddresses } from './support/cleanup'

// Full product checkout: cart -> delivery address -> online payment -> confirmation.
// Order creation, Razorpay and verification are faked (see support/fakePayments);
// the cart, address saving and all pages are real.
test.afterEach(async ({ page }) => { await deleteE2EAddresses(page) })

test('checkout with online payment reaches the order confirmation', async ({ page }) => {
  const calls = await fakePayments(page)
  await clearCart(page)
  const { name } = await openCheapestProduct(page)
  await page.getByRole('button', { name: 'Add to cart', exact: true }).first().click()
  await cartButton(page).click()
  await page.getByRole('button', { name: /Proceed to Checkout/i }).click()
  await expect(page).toHaveURL(/\/checkout\/shipping/)

  // Delivery address: pick a saved one, or fill the new-address form.
  if (await page.getByRole('heading', { name: 'New Address' }).isVisible().catch(() => false)) {
    await page.getByPlaceholder('10-digit mobile number').fill('9999999999')
    await inputBeforeLabel(page, 'PIN Code *').fill('560001')
    // The PIN code fills city and state from a postal lookup; wait for it.
    await expect(inputBeforeLabel(page, 'City *')).not.toHaveValue('', { timeout: 15_000 })
    await inputBeforeLabel(page, 'House / Flat No. *').fill('E2E-CHK')
    // Saves the address and goes straight to payment.
    await page.getByRole('button', { name: 'Save & Deliver Here' }).click()
  } else {
    await page.getByRole('button', { name: 'Proceed to Payment' }).click()
  }
  await expect(page).toHaveURL(/\/checkout\/payment/)

  await page.getByRole('button', { name: /^Pay ₹[\d,]+ with Razorpay/i }).click()
  await expect(page).toHaveURL(/\/checkout\/confirm/)
  await expect(page.getByText(/Order Confirmed/i).first()).toBeVisible()

  // What the frontend sent to the backend
  expect(calls.orders).toHaveLength(1)
  expect(calls.orders[0].items).toHaveLength(1)
  expect(calls.orders[0].items[0].qty).toBe(1)
  // The fields the backend, Shiprocket and the admin portal read from the order address
  expect(calls.orders[0].address).toMatchObject({
    full_name: expect.any(String), phone: expect.stringMatching(/^\d{10}$/), line1: expect.any(String),
    city: expect.any(String), state: expect.any(String), pincode: expect.stringMatching(/^\d{6}$/),
  })
  expect(calls.verifies[0]).toMatchObject({ orderId: FAKE.orderId, razorpay_payment_id: FAKE.paymentId })
  await expect(page.getByText(name).first()).toBeVisible()
})
