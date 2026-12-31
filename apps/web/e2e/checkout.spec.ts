import { test, expect } from '@playwright/test'
import { openCheapestProduct, cartButton, clearCart } from './support/shop'
import { inputBeforeLabel } from './support/form'
import { fakePayments, FAKE } from './support/fakePayments'
import { deleteE2EAddresses } from './support/cleanup'

// Full product checkout: cart -> one-page checkout (address + online payment) -> confirmation.
// Order creation, Razorpay and verification are faked (see support/fakePayments);
// the cart, address saving and all pages are real.
test.afterEach(async ({ page }) => { await deleteE2EAddresses(page) })

test('checkout with online payment reaches the order confirmation', async ({ page }) => {
  const calls = await fakePayments(page)
  await clearCart(page)
  const { name } = await openCheapestProduct(page)
  await page.getByRole('button', { name: 'Add to cart', exact: true }).first().click()
  await cartButton(page).click()
  await page.getByRole('link', { name: /^Checkout/ }).click()
  await expect(page).toHaveURL(/\/checkout$/)

  // Wait for the cart and the saved addresses to load before choosing a path.
  await expect(page.getByRole('heading', { name: 'Delivery address' })).toBeVisible()
  await expect(page.getByText('Loading your saved addresses…')).toBeHidden()

  // Delivery address: a saved one is picked already; otherwise fill the form.
  if (await page.getByLabel('Pincode').isVisible()) {
    await page.getByLabel('First name').fill('E2E')
    await page.getByLabel(/Mobile number/).fill('9999999999')
    await page.getByLabel('Pincode').fill('560001')
    // The PIN code fills city and state from a postal lookup; wait for it.
    await expect(page.getByLabel('City')).not.toHaveValue('', { timeout: 15_000 })
    await page.getByLabel('House / flat no.').fill('E2E-CHK')
  }

  // The terms box starts ticked. Unticked, paying stops with a message next
  // to the pay button and the box is focused.
  const terms = page.getByRole('checkbox', { name: /I agree to the terms/ })
  await expect(terms).toBeChecked()
  await terms.uncheck()
  await page.getByRole('button', { name: /Pay securely/ }).click()
  await expect(page.getByRole('alert')).toHaveText(/tick the box to accept the terms/)
  await expect(terms).toBeFocused()
  await terms.check()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('button', { name: /Pay securely/ }).click()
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

test('checkout with cash on delivery adds the ₹29 fee and confirms without Razorpay', async ({ page }) => {
  const calls = await fakePayments(page)
  await clearCart(page)
  const { name } = await openCheapestProduct(page)
  await page.getByRole('button', { name: 'Add to cart', exact: true }).first().click()
  await cartButton(page).click()
  await page.getByRole('link', { name: /^Checkout/ }).click()
  await expect(page.getByRole('heading', { name: 'Delivery address' })).toBeVisible()
  await expect(page.getByText('Loading your saved addresses…')).toBeHidden()
  if (await page.getByLabel('Pincode').isVisible()) {
    await page.getByLabel('First name').fill('E2E')
    await page.getByLabel(/Mobile number/).fill('9999999999')
    await page.getByLabel('Pincode').fill('560001')
    await expect(page.getByLabel('City')).not.toHaveValue('', { timeout: 15_000 })
    await page.getByLabel('House / flat no.').fill('E2E-COD')
  }

  const summary = page.getByLabel('Your order')
  await expect(summary).not.toContainText('COD fee')
  await page.locator('label.opt', { hasText: 'Cash on delivery' }).click()
  await expect(page.getByRole('radio', { name: /Cash on delivery/ })).toBeChecked()
  await expect(summary).toContainText('COD fee₹29')
  await expect(summary).toContainText('To pay on delivery')

  await page.getByRole('checkbox', { name: /I agree to the terms/ }).check()
  await page.getByRole('button', { name: /Place order/ }).click()
  await expect(page).toHaveURL(/\/checkout\/confirm/)
  await expect(page.getByText(/to pay on delivery/i).first()).toBeVisible()

  expect(calls.orders).toHaveLength(1)
  expect(calls.orders[0].paymentMode).toBe('COD')
  expect(calls.verifies).toHaveLength(0)
  await expect(page.getByText(name).first()).toBeVisible()
})
