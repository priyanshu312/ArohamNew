import { expect, type Page } from '@playwright/test'

// Deletes every saved address of the test customer whose house number starts
// with "E2E-" (left behind by earlier or failed runs). Uses the real UI.
export async function deleteE2EAddresses(page: Page) {
  await page.goto('/profile?tab=addresses')
  await expect(page.getByRole('tab', { name: 'Addresses', selected: true })).toBeVisible()
  await expect(page.getByText('Loading your saved addresses…')).toBeHidden()
  for (let i = 0; i < 10; i++) {
    const card = page.locator('.rowcard', { hasText: /E2E-/ }).first()
    if (!(await card.isVisible().catch(() => false))) return
    await card.getByRole('button', { name: 'Delete' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Yes, delete' }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
  }
}
