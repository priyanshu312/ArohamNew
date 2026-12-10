import { test, expect } from '@playwright/test'

// Profile and My Orders in the account page (real backend, test customer).
test('edit the profile and see it saved', async ({ page }) => {
  const city = `E2E City ${Date.now() % 100000}`
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Edit Profile' }).click()
  await page.locator('#profile-city').fill(city)
  await page.getByRole('button', { name: /Save Profile/ }).click()
  await expect(page.getByText(city).first()).toBeVisible()

  // Still there after a reload: it came from the database, not the page.
  await page.reload()
  await expect(page.getByText(city).first()).toBeVisible()
})

test('My Orders loads from the backend', async ({ page }) => {
  await page.goto('/profile?tab=orders')
  await expect(page.getByText("We couldn't load your orders")).toHaveCount(0)
  await expect(page.getByText(/No orders yet|Order #|ORD/i).first()).toBeVisible()
})
