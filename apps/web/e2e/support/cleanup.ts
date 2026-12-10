import { expect, type Page } from '@playwright/test'

// Deletes every saved address of the test customer whose house number starts
// with "E2E-" (left behind by earlier or failed runs). Uses the real UI.
export async function deleteE2EAddresses(page: Page) {
  await page.goto('/profile?tab=addresses')
  await expect(page.getByRole('heading', { name: 'Your Saved Addresses' })).toBeVisible()
  await page.waitForTimeout(1000)
  for (let i = 0; i < 10; i++) {
    const leftover = page.getByText(/E2E-[\w-]+,/).first()
    if (!(await leftover.isVisible().catch(() => false))) return
    const card = leftover.locator('xpath=ancestor::div[.//button][1]')
    await card.getByRole('button').nth(1).click()
    const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog')).first()
    await dialog.getByRole('button', { name: /Delete|Remove|Yes/i }).last().click()
    await page.waitForTimeout(800)
  }
}
