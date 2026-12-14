import { expect, test, type Page } from '@playwright/test'
import { loadSample } from './helpers'

const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)

test('Startseite ist am Handy bedienbar und zeigt den Handy-Tipp', async ({ page }) => {
  await page.goto('/')
  expect(await noHorizontalScroll(page)).toBe(true)

  const tip = page.getByText('Am Handy oder Tablet')
  await tip.click()
  await expect(page.getByText('Android:')).toBeVisible()
  await expect(page.getByText('iPhone und iPad:')).toBeVisible()
  expect(await noHorizontalScroll(page)).toBe(true)
})

test('Bücherliste und Buchansicht laufen nicht über den Rand', async ({ page }) => {
  await loadSample(page)
  expect(await noHorizontalScroll(page)).toBe(true)

  await page.getByTestId('search').fill('the')
  expect(await noHorizontalScroll(page)).toBe(true)
  await page.getByTestId('search').fill('')

  await page
    .getByRole('link', { name: /Moby Dick/ })
    .first()
    .click()
  await expect(page.getByTestId('book-title')).toBeVisible()
  expect(await noHorizontalScroll(page)).toBe(true)
})

test('Eingabefelder sind mindestens 16px groß (kein Zoom auf iOS)', async ({ page }) => {
  await loadSample(page)
  for (const id of ['search', 'sort']) {
    const size = await page
      .getByTestId(id)
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
    expect(size).toBeGreaterThanOrEqual(16)
  }
})

test('Bedienelemente sind groß genug zum Tippen', async ({ page }) => {
  await loadSample(page)
  for (const id of ['theme-toggle', 'font-larger']) {
    const box = await page.getByTestId(id).boundingBox()
    expect(box!.height).toBeGreaterThanOrEqual(36)
    expect(box!.width).toBeGreaterThanOrEqual(36)
  }
})

test('Listenansicht, Autorengruppen und Gliederung laufen nicht über den Rand', async ({
  page,
}) => {
  await loadSample(page)
  await page.getByTestId('view-list').click()
  await page.getByTestId('group-author').check()
  expect(await noHorizontalScroll(page)).toBe(true)

  await page
    .getByRole('link', { name: /Moby Dick/ })
    .first()
    .click()
  await page.getByTestId('group-position').click()
  expect(await noHorizontalScroll(page)).toBe(true)
})
