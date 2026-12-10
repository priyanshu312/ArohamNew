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
