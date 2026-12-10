import { test, expect } from '@playwright/test'

test('home page loads with the Ishavya brand', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Ishavya/)
})
