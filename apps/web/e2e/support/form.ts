import type { Locator, Page } from '@playwright/test'

// Some current forms show a label next to an input without linking the two,
// so getByLabel cannot find them. These helpers find the input by its label text.
export const inputAfterLabel = (page: Page | Locator, label: string): Locator =>
  page.getByText(label, { exact: true }).first().locator('xpath=following::input[1]')

export const inputBeforeLabel = (page: Page | Locator, label: string): Locator =>
  page.getByText(label, { exact: true }).first().locator('xpath=preceding::input[1]')
