import { test, expect } from '@playwright/test'
import { openCheapestProduct } from './support/shop'

// Signed-out visitors: browsing works, protected pages send them to login and
// remember where they were going.
test.use({ storageState: { cookies: [], origins: [] } })

for (const path of ['/profile', '/checkout']) {
  test(`signed-out visit to ${path} redirects to login`, async ({ page }) => {
    await page.goto(path)
    await expect(page).toHaveURL(new RegExp(`/auth\\?redirect=${encodeURIComponent(path).replace(/[%]/g, '%')}`))
  })
}

test('shop and consult pages are public', async ({ page }) => {
  await page.goto('/shop')
  await expect(page).toHaveURL(/\/shop$/)
  await page.goto('/consult')
  await expect(page).toHaveURL(/\/consult$/)
})

test('shop filters and sort live in the URL', async ({ page }) => {
  await page.goto('/shop?category=Yantra&sort=price-asc')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Yantras')
  const sort = page.getByRole('combobox', { name: 'Sort by' })
  await expect(sort).toHaveValue('price-asc')
  await expect(page).toHaveURL(/category=Yantra/)

  // Sorting again updates the URL, so Back from a product restores it.
  await sort.selectOption('rating')
  await expect(page).toHaveURL(/sort=rating/)
  await expect(page).toHaveURL(/category=Yantra/)

  // A price band narrows the list and is kept in the URL too.
  await page.getByRole('complementary', { name: 'Filters' }).getByLabel('Under ₹1,000').check()
  await expect(page).toHaveURL(/price=u1/)
  await expect(page.getByRole('button', { name: 'Remove filter Under ₹1,000' })).toBeVisible()
})

test('product page checks delivery to a PIN code', async ({ page }) => {
  await openCheapestProduct(page)
  await page.getByLabel('Delivery pincode').fill('1100')
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByText('Please enter a valid 6-digit pincode.')).toBeVisible()

  // Shiprocket is off locally, so this is the standard estimate.
  await page.getByLabel('Delivery pincode').fill('110001')
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByText(/Estimated delivery:/)).toBeVisible()
})

test('blog posts show the astrologer linked as their author', async ({ page }) => {
  await page.goto('/blog')
  // Authors come from blog_post_authors + the astrologer list, not the post file.
  await expect(page.getByText('Manish Dhiman').first()).toBeVisible()

  // Opening a post shows the article with its author and a way to book them.
  await page.locator('.j-grid .post').first().click()
  await expect(page).toHaveURL(/\/blog\/[\w-]+$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: /Book a slot with|Book a consultation/ })).toBeVisible()
})

test('an unknown blog post shows the not-found page', async ({ page }) => {
  await page.goto('/blog/no-such-post')
  await expect(page.getByText(/not found|doesn.t exist|404/i).first()).toBeVisible()
})
