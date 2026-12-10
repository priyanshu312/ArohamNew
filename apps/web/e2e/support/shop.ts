import { expect, type Page } from '@playwright/test'

const API = process.env.E2E_API || 'http://localhost:5050'

// Opens a real product page (the cheapest active product) and returns its name.
export async function openCheapestProduct(page: Page): Promise<{ name: string; slug: string }> {
  const products: any[] = await (await page.request.get(`${API}/api/products`)).json()
  const p = products.filter(x => x.slug && Number(x.price) > 0).sort((a, b) => Number(a.price) - Number(b.price))[0]
  await page.goto(`/shop/${p.slug}`)
  await expect(page.getByRole('button', { name: 'Add to cart', exact: true }).first()).toBeVisible()
  return { name: p.name || p.title, slug: p.slug }
}

// Header cart button (desktop layout). It opens the /cart page.
export const cartButton = (page: Page) => page.getByRole('link', { name: 'Open cart' }).first()

// Empties the cart on the /cart page. A signed-in cart is stored on the
// server, so clearing browser storage alone is not enough.
export async function clearCart(page: Page) {
  // Wait for the signed-in cart to arrive from the server; until then the
  // page looks empty even when it isn't.
  await Promise.all([
    page.waitForResponse(r => /\/api\/cart$/.test(new URL(r.url()).pathname) && r.request().method() === 'GET'),
    page.goto('/cart'),
  ])
  const items = page.getByLabel('Cart items')
  for (let i = 0; i < 20; i++) {
    const remove = items.getByRole('button', { name: /^Remove / }).first()
    if (!(await remove.isVisible().catch(() => false))) break
    // Wait for the server to delete it: the next page loads the cart from the
    // server, and an in-flight delete would bring the item back.
    await Promise.all([
      page.waitForResponse(r => r.url().includes('/api/cart/') && r.request().method() === 'DELETE'),
      remove.click(),
    ])
  }
  await expect(page.getByText('Your cart is empty')).toBeVisible()
}
