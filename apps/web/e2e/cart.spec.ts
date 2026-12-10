import { test, expect } from '@playwright/test'
import { openCheapestProduct, cartButton, clearCart } from './support/shop'

test('add a product to the cart from its page', async ({ page }) => {
  await clearCart(page)
  const { name } = await openCheapestProduct(page)
  const before = 0

  await page.getByRole('button', { name: 'Add to cart', exact: true }).first().click()
  await expect(cartButton(page)).toContainText(String(before + 1))
  await expect(page.getByText(`${name} added to your cart.`)).toBeVisible()

  await cartButton(page).click()
  await expect(page).toHaveURL(/\/cart$/)
  const cart = page.getByLabel('Cart items')
  await expect(cart.getByText(name).first()).toBeVisible()

  // Quantity changes reach the server, so they survive a reload.
  await Promise.all([
    page.waitForResponse(r => r.url().includes('/api/cart/') && r.request().method() === 'PUT'),
    cart.getByRole('button', { name: `Increase ${name}` }).click(),
  ])
  await page.reload()
  await expect(page.getByLabel('Cart items').getByText('2', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Checkout/ })).toBeVisible()
})
