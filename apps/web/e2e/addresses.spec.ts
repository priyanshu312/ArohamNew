import { test, expect } from '@playwright/test'
import { deleteE2EAddresses } from './support/cleanup'

test.beforeEach(async ({ page }) => { await deleteE2EAddresses(page) })

// Saved addresses in the account page: add, edit, delete (real backend, test customer).
test('add, edit and delete a saved address', async ({ page }) => {
  const house = `E2E-${Date.now() % 100000}`
  await page.goto('/profile?tab=addresses')
  await page.getByRole('button', { name: '+ Add a new address' }).click()

  await page.getByLabel('First name').fill('E2E Test Customer')
  await page.getByLabel(/Mobile number/).fill('9999999999')
  await page.getByLabel('Pincode').fill('560001')
  await page.getByLabel('House / flat no.').fill(house)
  await page.getByLabel(/Street and area/).fill('E2E Test Street')
  await page.getByLabel('City').fill('Bengaluru')
  await page.getByLabel('State').selectOption('Karnataka')
  await page.getByRole('button', { name: 'Save address' }).click()

  const cardOf = (text: string) => page.locator('.rowcard', { hasText: text })
  await expect(cardOf(house)).toBeVisible()

  // Edit
  await cardOf(house).getByRole('button', { name: 'Edit' }).click()
  const edited = `${house}-B`
  await page.getByLabel('House / flat no.').fill(edited)
  await page.getByRole('button', { name: 'Save address' }).click()
  await expect(cardOf(edited)).toBeVisible()

  // Delete (with confirmation)
  await cardOf(edited).getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Yes, delete' }).click()
  await expect(page.getByText(edited)).toHaveCount(0)
})
