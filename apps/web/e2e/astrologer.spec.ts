import { test, expect, type Page } from '@playwright/test'

// Astrologer sign-up, end to end through the real screens: the agency login
// page (astrologer mode, email code) → the astrologer dashboard → the 6-step
// partner wizard → the application status page.
//
// Real: login with the test astrologer (backend mock OTP), the dashboard and
// every wizard screen. Faked: the mobile OTP (Twilio) and the final submit, so
// no application row or phone number is written for the test astrologer, and
// it never appears to customers.
const ASTRO = {
  email: 'e2e.astrologer@example.com',
  name: 'E2E Test Astrologer',
  otp: '111111',
}

// A 2×2 PNG, enough for the photo step (the browser re-encodes it as JPEG).
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR42mP8z8DwnwEJMDEgARQ+AQBNbAEDGJmGEwAAAABJRU5ErkJggg==',
  'base64',
)

const BIO =
  'I learned Vedic astrology from my guru in Varanasi and have practised for twelve years. ' +
  'I focus on career and marriage questions and explain your chart in simple words.'

test.use({ storageState: { cookies: [], origins: [] } })

async function signInAsAstrologer(page: Page) {
  await page.goto('/auth?role=astrologer&tab=signup')
  await expect(page.getByRole('heading', { name: /Join as an astrologer|Astrologer login/ })).toBeVisible()
  // The sign-up tab asks for a name next to the email; give both.
  const nameField = page.getByLabel('Full name')
  if (await nameField.isVisible()) await nameField.fill(ASTRO.name)
  await page.getByLabel('Email address').fill(ASTRO.email)
  await page.getByRole('button', { name: /Get code/i }).click()
  const otpBox = page.locator('input[inputmode="numeric"], input[autocomplete="one-time-code"]').first()
  await expect(otpBox).toBeVisible()
  await otpBox.click()
  await page.keyboard.type(ASTRO.otp)
  await expect(page).toHaveURL(/\/astrologer/, { timeout: 20_000 })
}

test('a new astrologer signs up, completes the 6-step wizard and sees the status page', async ({ page }) => {
  let submitted: any = null
  await page.route('**/api/auth/phone/send', (r) => r.fulfill({ json: { success: true } }))
  await page.route('**/api/auth/phone/verify', (r) => r.fulfill({ json: { success: true, verified: true } }))
  await page.route('**/api/admin/onboarding/applications', async (r) => {
    if (r.request().method() !== 'POST') return r.fallback()
    submitted = r.request().postDataJSON()
    await r.fulfill({
      json: {
        success: true,
        application: {
          id: submitted.id, application_number: 'ASTRO-2026-0000', status: 'SUBMITTED', is_live: false,
          full_name: submitted.full_name, display_name: submitted.display_name, email: submitted.email,
          primary_expertise: submitted.primary_expertise, topics: submitted.topics, languages: submitted.languages,
        },
      },
    })
  })

  await signInAsAstrologer(page)

  // Step 1: mobile number
  await expect(page.getByText('Mobile Verification').first()).toBeVisible({ timeout: 20_000 })
  await page.getByPlaceholder('Enter your 10-digit mobile number').fill('9876500001')
  await page.getByRole('button', { name: /Send OTP Verification Code/i }).click()
  await page.getByPlaceholder('Enter 6-digit OTP').fill('111111')
  await page.getByRole('button', { name: /Verify Code/i }).click()

  // Step 2: basic information. A verified number moves on by itself; the
  // name and email come from the login and are locked.
  await expect(page.getByText('Step 2: Basic Personal Information')).toBeVisible()
  await expect(page.getByPlaceholder('e.g. Acharya Devrat Sharma')).toHaveValue(ASTRO.name)
  await expect(page.getByPlaceholder('e.g. devrat.sharma@gmail.com')).toHaveValue(ASTRO.email)
  await page.getByPlaceholder('e.g. Acharya Devrat', { exact: true }).fill('E2E Acharya')
  await page.locator('input[type="date"]').fill('1980-05-12')
  await page.getByPlaceholder('e.g. Varanasi / New Delhi').fill('Varanasi')
  await page.getByRole('button', { name: /Next Step/i }).click()

  // Step 3: methods, topics, languages. A topic is required.
  await expect(page.getByText('Topics you help with')).toBeVisible()
  await expect(page.getByRole('button', { name: /Kundli Matching \(Gun Milan\)/ })).toBeVisible()
  await page.getByRole('button', { name: /Next Step/i }).click()
  await expect(page.getByText('Please select at least one topic you help with.')).toBeVisible()
  await page.getByRole('button', { name: /\+\s*Career & Job/ }).click()
  await page.getByRole('button', { name: /\+\s*Marriage/ }).click()
  await page.getByRole('button', { name: /Next Step/i }).click()

  // Step 4: lineage (optional) and the bio (required, 150+ characters)
  await page.getByRole('button', { name: /Next Step/i }).click()
  await expect(page.getByText(/Please write at least 150 characters about yourself/)).toBeVisible()
  await page.getByLabel(/About you/).fill(BIO)
  await page.getByRole('button', { name: /Next Step/i }).click()

  // Step 5: photo (required)
  await page.locator('input[type="file"]').first().setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG })
  await page.getByRole('button', { name: /Next Step/i }).click()

  // Step 6: identity, bank, declaration and the Partner Agreement
  await page.getByPlaceholder('Enter 12-digit Aadhaar number').fill('123412341234')
  await page.getByPlaceholder('e.g. ABCDE1234F').fill('ABCDE1234F')
  await page.getByPlaceholder('As appearing on bank passbook').fill(ASTRO.name)
  await page.getByPlaceholder('Enter Account Number').fill('123456789012')
  await page.getByPlaceholder('e.g. SBIN0001234').fill('SBIN0001234')
  await page.locator('#termsCheck').check()
  await page.getByRole('button', { name: /Submit Application/i }).click()
  await expect(page.getByText('Please read and accept the Astrologer Partner Agreement.')).toBeVisible()
  // The agreement opens in a pop-up on the same page (a new tab is often
  // blocked in in-app browsers), and "I agree" ticks the box.
  await page.getByRole('button', { name: 'Astrologer Partner Agreement' }).click()
  const agreement = page.getByRole('dialog', { name: 'Astrologer Partner Agreement' })
  await expect(agreement.getByText('You receive 70% of the price the customer paid')).toBeVisible()
  await agreement.getByRole('button', { name: 'I agree' }).click()
  await expect(agreement).toBeHidden()
  await expect(page.locator('#agreementCheck')).toBeChecked()
  await page.getByRole('button', { name: /Submit Application/i }).click()

  // What reached the server, and the status page after it.
  await expect.poll(() => submitted).not.toBeNull()
  expect(submitted.partner_agreement_accepted).toBe(true)
  expect(submitted.bio).toBe(BIO)
  expect(submitted.topics).toEqual(expect.arrayContaining(['Career & Job', 'Marriage']))
  expect(submitted.primary_expertise.length).toBeGreaterThan(0)
  expect(String(submitted.profile_picture_url)).toMatch(/^data:image\/jpeg;base64,/)
  await expect(page.getByText('ASTRO-2026-0000').first()).toBeVisible({ timeout: 15_000 })
})

test('the Astrologer Partner Agreement page states the split, commission and payouts', async ({ page }) => {
  await page.goto('/astrologer-terms')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Astrologer Partner')
  await expect(page.getByText('You receive 70% of the price the customer paid')).toBeVisible()
  await expect(page.getByText(/you earn 10% of what the customer paid/)).toBeVisible()
  await expect(page.getByText(/Earnings are paid weekly, every Monday/)).toBeVisible()
})

test('a signed-in astrologer can browse the site but not buy or book', async ({ page }) => {
  await signInAsAstrologer(page)

  // Site pages open instead of bouncing to the dashboard.
  for (const path of ['/', '/about', '/blog', '/faq']) {
    await page.goto(path)
    await expect(page).toHaveURL(new RegExp(`${path === '/' ? '/$' : path}`))
    await expect(page.locator('main h1, .ish h1').first()).toBeVisible()
  }

  // Buying shows a note and leaves the cart alone.
  await page.goto('/shop')
  await expect(page).toHaveURL(/\/shop/)
  await page.getByRole('button', { name: /^Add .+ to cart$/ }).first().click()
  await expect(page.getByRole('status').filter({ hasText: "Astrologer accounts can't buy or book" })).toBeVisible()

  // Booking shows the same note instead of the booking window.
  await page.goto('/consult')
  await page.getByRole('button', { name: 'Book a slot' }).first().click()
  await expect(page.getByRole('status').filter({ hasText: "Astrologer accounts can't buy or book" })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // Customer pages say who they're for.
  for (const path of ['/cart', '/wishlist', '/checkout', '/profile']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: 'This page is for customers' })).toBeVisible()
  }
  await page.getByRole('link', { name: /Go to your dashboard/ }).click()
  await expect(page).toHaveURL(/\/astrologer/)
})
