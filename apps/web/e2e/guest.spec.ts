import { test, expect } from '@playwright/test'

// Signed-out visitors: browsing works, protected pages send them to login and
// remember where they were going.
test.use({ storageState: { cookies: [], origins: [] } })

for (const path of ['/profile', '/checkout/shipping', '/checkout/payment']) {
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
  await expect(page.getByRole('combobox')).toHaveText(/Price: Low to High/)
  await expect(page).toHaveURL(/category=Yantra/)
  await expect(page).toHaveURL(/sort=price-asc/)

  // Sorting again updates the URL, so Back from a product restores it.
  await page.getByRole('combobox').click()
  await page.getByRole('option', { name: 'Highest Rated' }).click()
  await expect(page).toHaveURL(/sort=rating/)
  await expect(page).toHaveURL(/category=Yantra/)
})
