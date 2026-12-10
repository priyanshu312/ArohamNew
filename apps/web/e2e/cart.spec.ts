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
  const cart = page.locator('[aria-label="Shopping cart"]')
  await expect(cart).toBeVisible()
  await expect(cart.getByText(name).first()).toBeVisible()
  await expect(cart.getByRole('button', { name: /Proceed to Checkout/i })).toBeVisible()
})
