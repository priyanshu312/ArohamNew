import fs from 'node:fs'
import { test as setup, expect } from '@playwright/test'
import { E2E_USER, AUTH_STATE } from './support/user'

// Logs the test customer in through the real login screen (email + OTP) and
// saves the browser state, so other tests start already signed in.
setup('sign in the test customer', async ({ page, browser }) => {
  // Reuse the saved sign-in while it is still valid: the backend rate-limits OTP
  // requests, so logging in on every run would soon be blocked.
  if (fs.existsSync(AUTH_STATE)) {
    const ctx = await browser.newContext({ storageState: AUTH_STATE })
    const probe = await ctx.newPage()
    await probe.goto('/profile')
    await probe.waitForTimeout(1500)
    const stillSignedIn = !/\/auth/.test(probe.url())
    await ctx.close()
    if (stillSignedIn) return
  }

  await page.goto('/auth')
  await page.getByPlaceholder('you@example.com').fill(E2E_USER.email)
  await page.getByRole('button', { name: /Sign In with OTP/i }).click()

  // First run: the account does not exist yet, so the page switches to sign-up.
  const otpBox = page.locator('input[inputmode="numeric"], input[autocomplete="one-time-code"]').first()
  const signupBtn = page.getByRole('button', { name: /Get OTP & Create Account/i })
  await expect(otpBox.or(signupBtn)).toBeVisible()
  if (await signupBtn.isVisible()) {
    await page.getByLabel(/Full Name/i).first().fill(E2E_USER.name)
    await signupBtn.click()
  }

  await expect(otpBox).toBeVisible()
  await otpBox.click()
  await page.keyboard.type(E2E_USER.otp)

  // New accounts are asked for profile details once.
  const finish = page.getByRole('button', { name: /Complete|Continue|Finish|Save/i })
  await page.waitForTimeout(1500)
  if (await page.locator('#auth-input-dob').isVisible().catch(() => false)) {
    await page.locator('#auth-input-dob').fill('1990-01-01')
    await page.locator('#auth-input-gender').selectOption({ index: 1 })
    await finish.first().click()
  }

  await expect(page).not.toHaveURL(/\/auth/)
  await page.context().storageState({ path: AUTH_STATE })
})
