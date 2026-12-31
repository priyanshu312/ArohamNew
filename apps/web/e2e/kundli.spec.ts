import { test, expect, type Page } from '@playwright/test'

// Free Kundli: home band -> /kundli -> birth details -> PDF download.
// Needs the web app started with VITE_FEATURE_KUNDLI=true (the flag is off by
// default). The place lookup and the two Kundli endpoints are faked, so no VedAstro call is made,
// no Chrome render runs and the test customer's one report isn't used up.
async function fakeKundli(page: Page, status: 'done' | null = null) {
  const sent: any[] = []
  await page.route('https://photon.komoot.io/api/**', route => route.fulfill({ json: { features: [
    { geometry: { coordinates: [83.0076, 25.3356] }, properties: { name: 'Varanasi', state: 'Uttar Pradesh', country: 'India', osm_value: 'city' } },
  ] } }))
  await page.route('**/api/kundli/status', route => route.fulfill({ json: { status } }))
  await page.route('**/api/kundli/generate', async route => {
    sent.push(route.request().postDataJSON())
    await route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="Kundli-Asha.pdf"' },
      body: Buffer.from('%PDF-1.4\n%fake\n'),
    })
  })
  return sent
}

test.beforeEach(async ({ page }) => {
  await page.goto('/kundli')
  test.skip(await page.getByText(/wandered off/).isVisible(), 'Start the web app with VITE_FEATURE_KUNDLI=true')
})

test('make a free Kundli and download it', async ({ page }) => {
  const sent = await fakeKundli(page)
  await page.goto('/')
  await page.getByRole('link', { name: /Make my Kundli/ }).click()
  await expect(page).toHaveURL(/\/kundli$/)

  await page.getByLabel(/^Name/).fill('Asha')
  await page.getByRole('radio', { name: 'Female' }).click()
  await page.getByLabel('Date of birth').fill('1995-08-15')
  await page.getByLabel('Time of birth').fill('09:05')
  await page.getByLabel('Place of birth').fill('Varanasi')
  await page.getByRole('button', { name: 'Varanasi, Uttar Pradesh, India' }).click()
  await expect(page.getByText('✓ Varanasi, Uttar Pradesh, India')).toBeVisible()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /Make my free Kundli/ }).click()
  expect((await download).suggestedFilename()).toBe('Kundli-Asha.pdf')
  await expect(page.getByText('Your Kundli is ready')).toBeVisible()
  expect(sent).toEqual([{ name: 'Asha', gender: 'Female', location: 'Varanasi, Uttar Pradesh, India', lat: 25.3356, lon: 83.0076, date: '15/08/1995', time: '09:05' }])
})

test('an account that already had its Kundli sees no form', async ({ page }) => {
  await fakeKundli(page, 'done')
  await page.goto('/kundli')
  await expect(page.getByText("You've made your free Kundli")).toBeVisible()
  await expect(page.getByLabel('Place of birth')).toHaveCount(0)
})
