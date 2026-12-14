import { expect, test, type Page } from '@playwright/test'
import { bookTitles, loadSample } from './helpers'

/** Ein Buch mit sieben Markierungen in vier Monaten und ein zweites Buch desselben Autors. */
function bigFile(): Buffer {
  const entry = (title: string, loc: number, date: string, text: string) =>
    `${title} (Mann, Thomas)\n- Your Highlight on page ${loc} | Location ${loc}-${loc + 1} | Added on ${date}\n\n${text}\n==========\n`
  return Buffer.from(
    [
      entry('Der Zauberberg', 50, 'Monday, January 6, 2025 10:00:00 AM', 'Eintrag Januar eins'),
      entry('Der Zauberberg', 120, 'Tuesday, January 7, 2025 10:00:00 AM', 'Eintrag Januar zwei'),
      entry('Der Zauberberg', 300, 'Saturday, February 8, 2025 10:00:00 AM', 'Eintrag Februar'),
      entry('Der Zauberberg', 900, 'Monday, March 10, 2025 10:00:00 AM', 'Eintrag März eins'),
      entry('Der Zauberberg', 20, 'Tuesday, March 11, 2025 10:00:00 AM', 'Eintrag März zwei'),
      entry('Der Zauberberg', 450, 'Friday, April 11, 2025 10:00:00 AM', 'Eintrag April'),
      entry('Der Zauberberg', 700, 'Saturday, April 12, 2025 10:00:00 AM', 'Eintrag April zwei'),
      entry('Buddenbrooks', 10, 'Monday, January 6, 2025 10:00:00 AM', 'Buddenbrooks Eintrag'),
    ].join(''),
  )
}

async function loadBig(page: Page) {
  await page.goto('/')
  await page.locator('input[type=file]').setInputFiles({
    name: 'big.txt',
    mimeType: 'text/plain',
    buffer: bigFile(),
  })
  await expect(page.getByTestId('summary')).toContainText('2 Bücher')
}

test.describe('Bücherliste: Ansichten und Autorengruppen', () => {
  test('wechselt zwischen Karten und Liste und merkt es sich', async ({ page }) => {
    await loadBig(page)
    await expect(page.getByTestId('view-cards')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-testid=book-list] .bar').first()).toBeVisible()

    await page.getByTestId('view-list').click()
    await expect(page.getByTestId('view-list')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-testid=book-list] .bar')).toHaveCount(0)
    await expect(bookTitles(page)).toHaveCount(2)

    await page.reload()
    await expect(page.getByTestId('view-list')).toHaveAttribute('aria-pressed', 'true')
  })

  test('die schmale Liste ist niedriger als die Karten', async ({ page }) => {
    await loadSample(page)
    const link = page.locator('[data-testid=book-list] a').first()
    const card = (await link.boundingBox())!.height
    await page.getByTestId('view-list').click()
    const row = (await link.boundingBox())!.height
    expect(row).toBeLessThan(card)
  })

  test('gruppiert nach Autor und klappt Gruppen auf und zu', async ({ page }) => {
    await loadBig(page)
    await expect(page.getByTestId('author-group')).toHaveCount(1)
    await page.getByTestId('group-author').check()
    await expect(page.getByTestId('author-group')).toHaveCount(1)
    await expect(page.getByTestId('group-toggle')).toContainText('Thomas Mann')
    await expect(page.getByTestId('group-toggle')).toContainText('2 Bücher')
    await expect(bookTitles(page)).toHaveText(['Buddenbrooks', 'Der Zauberberg'])

    await page.getByTestId('group-toggle').click()
    await expect(page.getByTestId('group-toggle')).toHaveAttribute('aria-expanded', 'false')
    await expect(bookTitles(page)).toHaveCount(0)

    await page.getByTestId('group-toggle').click()
    await expect(bookTitles(page)).toHaveCount(2)
  })

  test('„Alle zuklappen“ und „Alle aufklappen“ wirken auf jede Gruppe', async ({ page }) => {
    await loadSample(page)
    await page.getByTestId('group-author').check()
    await expect(page.getByTestId('author-group')).toHaveCount(5)
    await page.getByTestId('collapse-all').click()
    await expect(bookTitles(page)).toHaveCount(0)
    await page.getByTestId('expand-all').click()
    await expect(bookTitles(page)).toHaveCount(5)
  })

  test('bei einer Suche sind alle Gruppen offen, und die Wahl bleibt nach Reload', async ({
    page,
  }) => {
    await loadBig(page)
    await page.getByTestId('group-author').check()
    await page.getByTestId('collapse-all').click()
    await page.getByTestId('search').fill('Buddenbrooks')
    await expect(bookTitles(page)).toHaveText(['Buddenbrooks'])
    await page.getByTestId('search').fill('')
    await expect(bookTitles(page)).toHaveCount(0)

    await page.reload()
    await expect(page.getByTestId('group-author')).toBeChecked()
  })
})

test.describe('Buchansicht: Gliederung der Einträge', () => {
  test('gliedert ein Buch über mehrere Monate standardmäßig nach Monat', async ({ page }) => {
    await loadBig(page)
    await page.getByRole('link', { name: /Zauberberg/ }).click()
    await expect(page.getByTestId('group-month')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByTestId('group-heading')).toContainText([
      'April 2025',
      'März 2025',
      'Februar 2025',
      'Januar 2025',
    ])
    // Innerhalb eines Monats chronologisch.
    const jan = page.getByTestId('clipping-group').last()
    await expect(jan.getByTestId('clipping').first()).toContainText('Januar eins')
  })

  test('wechselt auf Positionsbereiche und merkt sich die Wahl', async ({ page }) => {
    await loadBig(page)
    await page.getByRole('link', { name: /Zauberberg/ }).click()
    await page.getByTestId('group-position').click()
    await expect(page.getByTestId('group-heading')).toContainText([
      'Position 0–99',
      'Position 100–199',
      'Position 300–399',
      'Position 400–499',
      'Position 700–799',
      'Position 900–999',
    ])

    await page.reload()
    // Nach dem Reload sind die Daten im Browser gespeichert, die Ansicht bleibt.
    await expect(page.getByTestId('group-position')).toHaveAttribute('aria-pressed', 'true')
  })

  test('„Keine“ zeigt alle Einträge ohne Zwischenüberschriften', async ({ page }) => {
    await loadBig(page)
    await page.getByRole('link', { name: /Zauberberg/ }).click()
    await page.getByTestId('group-none').click()
    await expect(page.getByTestId('group-heading')).toHaveCount(0)
    await expect(page.getByTestId('clipping')).toHaveCount(7)
  })

  test('kleine Bücher bleiben ohne Zwischenüberschriften', async ({ page }) => {
    await loadSample(page)
    await page.getByRole('link', { name: /Faust/ }).first().click()
    await expect(page.getByTestId('group-none')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByTestId('group-heading')).toHaveCount(0)
  })

  test('Positionsgruppen enthalten zusammen alle Einträge', async ({ page }) => {
    await loadBig(page)
    await page.getByRole('link', { name: /Zauberberg/ }).click()
    await page.getByTestId('group-position').click()
    await expect(page.getByTestId('clipping')).toHaveCount(7)
    await expect(page.getByTestId('clipping-group')).toHaveCount(6)
  })
})
