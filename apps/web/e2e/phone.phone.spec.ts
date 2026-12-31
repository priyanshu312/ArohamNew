import { test, expect, type Page } from '@playwright/test'

// Phone layout from the agency's v2 mobile pass (design/agency-v2). Runs in the
// "phone" project (390 px, touch). Checks the pieces that need our markup, not
// only CSS, and that no launch page scrolls sideways at common phone widths.

const API = process.env.E2E_API || 'http://localhost:5050'

async function productSlug(page: Page) {
  const products: any[] = await (await page.request.get(`${API}/api/products`)).json()
  return products.find(p => p.slug && Number(p.price) > 0).slug as string
}

const PAGES = ['/', '/shop', '/consult', '/cart', '/checkout', '/profile', '/wishlist', '/blog', '/about',
  '/contact', '/faq', '/track-order', '/privacy', '/terms', '/returns', '/shipping', '/disclaimer', '/no-such-page']

for (const width of [360, 390, 414]) {
  test(`no launch page scrolls sideways at ${width}px`, async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width, height: 844 })
    const wide: string[] = []
    for (const path of [...PAGES, `/shop/${await productSlug(page)}`]) {
      await page.goto(path)
      await page.waitForLoadState('networkidle').catch(() => {})
      const sw = await page.evaluate(() => document.documentElement.scrollWidth)
      if (sw > width) wide.push(`${path} (${sw}px)`)
    }
    expect(wide).toEqual([])
  })
}

test.describe('home hero carousel', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('moves to the next panel by itself, and the dots jump to a panel', async ({ page }) => {
    await page.goto('/')
    const dots = page.getByRole('button', { name: /^Show slide/ })
    await expect(dots).toHaveCount(2)
    await expect(dots.nth(0)).toHaveClass(/on/)
    // 4.5 s interval, plus the smooth scroll.
    await expect(dots.nth(1)).toHaveClass(/on/, { timeout: 8_000 })
    await dots.nth(0).click()
    await expect(dots.nth(0)).toHaveClass(/on/)
  })
})

test('home hero stays still when the visitor asks for reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const dots = page.getByRole('button', { name: /^Show slide/ })
  await expect(dots.nth(0)).toHaveClass(/on/)
  await page.waitForTimeout(5_500)
  await expect(dots.nth(0)).toHaveClass(/on/)
})

test('shop: phone bar searches, filters, sorts and picks a category', async ({ page }) => {
  await page.goto('/shop')
  const grid = page.locator('.products .product')
  await expect(grid.first()).toBeVisible()

  // "Add to cart" sits under the details, not over the photo.
  const card = grid.first()
  const img = await card.locator('.p-img').boundingBox()
  const btn = await card.locator('.p-add').boundingBox()
  expect(btn!.y).toBeGreaterThanOrEqual(img!.y + img!.height)

  // The desktop sort menu is hidden; sort lives in the filter drawer.
  await expect(page.getByRole('combobox', { name: 'Sort by' })).toBeHidden()
  await page.getByRole('button', { name: 'Filter', exact: true }).click()
  const drawer = page.getByRole('complementary', { name: 'Filters' })
  await drawer.getByLabel('Price: low to high').check()
  await page.locator('.sb-backdrop').click({ position: { x: 370, y: 400 } })
  await expect(page).toHaveURL(/sort=price-asc/)
  await expect(page.getByRole('button', { name: 'Filter', exact: true })).toHaveClass(/on/)

  // Search opens a field under the bar; closing it clears the search.
  const before = await grid.count()
  const bar = page.locator('.mf')
  await bar.getByRole('button', { name: 'Search', exact: true }).click()
  const field = page.locator('.mf-search input')
  await expect(field).toBeFocused()
  await field.fill('zzzz-no-such-product')
  await expect(page.getByText('Nothing matches these filters')).toBeVisible()
  await bar.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(grid).toHaveCount(before)

  // Category chips.
  const chips = page.getByRole('group', { name: 'Categories' })
  await chips.getByRole('button').nth(1).click()
  await expect(chips.getByRole('button').nth(1)).toHaveClass(/active/)
})

test('consult: phone bar, and our "How a consultation works" steps stay', async ({ page }) => {
  await page.goto('/consult')
  await expect(page.getByRole('button', { name: 'Filter', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Your bookings/ })).toBeVisible()
  await expect(page.getByText('Choose a 30-minute slot')).toBeVisible()
  await page.getByRole('button', { name: 'Filter', exact: true }).click()
  await expect(page.getByRole('complementary', { name: 'Filters' }).getByText('Sort by')).toBeVisible()
})

test('about: short intro and photo steps on phones', async ({ page }) => {
  await page.goto('/about')
  await expect(page.getByText('Too many people are told to fear their charts')).toBeVisible()
  await expect(page.getByText('Ishavya began with a simple frustration')).toBeHidden()
  await expect(page.locator('.jn-m .jn li')).toHaveCount(7)
  await expect(page.locator('.princ')).toBeHidden()
})

for (const path of ['/shop', '/consult']) {
  test(`${path}: the filter drawer sits on screen after scrolling, and the page behind stays still`, async ({ page }) => {
    await page.goto(path)
    await page.waitForLoadState('networkidle').catch(() => {})
    await page.waitForTimeout(600) // let the page fade-in finish
    await page.evaluate(() => scrollTo(0, 600))
    await page.locator('.mf').getByRole('button', { name: 'Filter', exact: true }).click()
    const drawer = page.getByRole('complementary', { name: 'Filters' })
    await expect(drawer.getByText('Clear all')).toBeInViewport()
    const box = await drawer.boundingBox()
    expect(box!.y).toBeGreaterThanOrEqual(-1)
    expect(box!.height).toBeLessThanOrEqual(844 + 1)
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
    await page.keyboard.press('Escape')
    await expect(page.locator('.sidebar.open')).toHaveCount(0)
  })
}
