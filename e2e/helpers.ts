import { fileURLToPath } from 'node:url'
import { expect, type Page } from '@playwright/test'

/** Deutsche Testdatei mit BOM und CRLF (3 Bücher). */
export const DE_FILE = fileURLToPath(
  new URL('../src/lib/__tests__/fixtures/de.txt', import.meta.url),
)

/** Englische Testdatei (3 Bücher). */
export const EN_FILE = fileURLToPath(
  new URL('../src/lib/__tests__/fixtures/en.txt', import.meta.url),
)

export async function loadSample(page: Page) {
  await page.goto('/')
  await page.getByTestId('load-sample').click()
  await expect(page.getByTestId('summary')).toContainText('6 Bücher')
}

export async function uploadFile(page: Page, path: string) {
  await page.locator('input[type=file]').setInputFiles(path)
}

export const bookTitles = (page: Page) => page.locator('[data-testid=book-list] .title')
