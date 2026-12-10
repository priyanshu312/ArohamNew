import { test, expect } from '@playwright/test'
import { inputAfterLabel } from './support/form'
import { deleteE2EAddresses } from './support/cleanup'

test.beforeEach(async ({ page }) => { await deleteE2EAddresses(page) })

// Saved addresses in the account page: add, edit, delete (real backend, test customer).
test('add, edit and delete a saved address', async ({ page }) => {
  const house = `E2E-${Date.now() % 100000}`
  await page.goto('/profile?tab=addresses')
  await page.getByRole('button', { name: 'Add Address' }).click()

  await inputAfterLabel(page, 'Full Name *').fill('E2E Test Customer')
  await inputAfterLabel(page, 'Phone Number *').fill('9999999999')
  await page.getByPlaceholder('6-digit PIN').fill('560001')
  await page.getByPlaceholder('e.g. 01A, B-402').fill(house)
  await inputAfterLabel(page, 'Street Address *').fill('E2E Test Street')
  await inputAfterLabel(page, 'City *').fill('Bengaluru')
  await inputAfterLabel(page, 'State *').fill('Karnataka')
  await page.getByRole('button', { name: 'Save Address' }).click()

  // The card's edit and delete buttons are icons without labels today, so they are
  // found by position inside the card that shows this address.
  const cardOf = (text: string) => page.getByText(text).first().locator('xpath=ancestor::div[.//button][1]')
  await expect(page.getByText(house).first()).toBeVisible()

  // Edit
  await cardOf(house).getByRole('button').nth(0).click()
  const edited = `${house}-B`
  await page.getByPlaceholder('e.g. 01A, B-402').fill(edited)
  await page.getByRole('button', { name: /Save Address|Update Address/i }).click()
  await expect(page.getByText(edited).first()).toBeVisible()

  // Delete (with confirmation)
  await cardOf(edited).getByRole('button').nth(1).click()
  const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog')).first()
  await dialog.getByRole('button', { name: /Delete|Remove|Yes/i }).last().click()
  await expect(page.getByText(edited)).toHaveCount(0)
})
