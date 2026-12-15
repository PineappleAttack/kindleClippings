import { expect, test } from '@playwright/test'
import { DE_FILE, loadSample, uploadFile } from './helpers'

test.describe('Suchfeedback', () => {
  test('sagt die Trefferzahl per Statusmeldung an', async ({ page }) => {
    await loadSample(page)
    const status = page.getByTestId('search-status')
    await expect(status).toHaveAttribute('aria-live', 'polite')
    await expect(status).toHaveText('')
    await page.getByTestId('search').fill('goethe')
    await expect(status).toContainText(/Gefunden: 1 Buch, \d+ Einträge?/)
  })

  test('zeigt bei fehlenden Treffern einen Hinweis mit Tipp und setzt die Suche zurück', async ({
    page,
  }) => {
    await loadSample(page)
    await page.getByTestId('search').fill('gibtesnicht')
    const empty = page.getByTestId('no-results')
    await expect(empty).toContainText('Keine Treffer für „gibtesnicht“')
    await expect(empty).toContainText('Tipp')
    await expect(page.getByTestId('search-status')).toContainText('Keine Treffer')
    await page.getByTestId('reset-search').click()
    await expect(page.getByTestId('search')).toHaveValue('')
    await expect(page.getByTestId('search')).toBeFocused()
    await expect(empty).toHaveCount(0)
  })

  test('übersetzt die Meldungen ins Englische', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'en-GB' })
    const page = await context.newPage()
    await page.goto('/')
    await page.getByTestId('load-sample').click()
    await page.getByTestId('search').fill('gibtesnicht')
    await expect(page.getByTestId('no-results')).toContainText('No matches for “gibtesnicht”')
    await context.close()
  })
})

test.describe('Import: Fehler und Ladezustand', () => {
  test('erklärt freundlich, wenn die Datei kein My Clippings.txt ist', async ({ page }) => {
    await page.goto('/')
    await page.locator('input[type=file]').setInputFiles({
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Einkaufsliste\nMilch'),
    })
    const error = page.getByTestId('import-error')
    await expect(error).toContainText('keine Kindle-Einträge')
    await expect(error).toContainText('documents')
  })

  test('meldet leere Dateien und Nicht-Textdateien', async ({ page }) => {
    await page.goto('/')
    const input = page.locator('input[type=file]')
    await input.setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('') })
    await expect(page.getByTestId('import-error')).toContainText('leer')
    await input.setInputFiles({
      name: 'a.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from([0x25, 0x50, 0x44, 0x46, 0x00, 0x01]),
    })
    await expect(page.getByTestId('import-error')).toContainText('keine Textdatei')
  })

  test('eine ungültige Datei lässt die geladene Bibliothek unberührt', async ({ page }) => {
    await page.goto('/')
    await uploadFile(page, DE_FILE)
    await expect(page.getByTestId('summary')).toContainText('3 Bücher')
    await page
      .getByTestId('replace-file')
      .locator('input[type=file]')
      .setInputFiles({
        name: 'x.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('nichts Brauchbares'),
      })
    await expect(page.getByRole('alert')).toContainText('keine Kindle-Einträge')
    await expect(page.getByTestId('summary')).toContainText('3 Bücher')
  })

  test('zeigt bei einer großen Datei Fortschritt und Platzhalter', async ({ page }) => {
    const entry =
      'Buch (Autor)\n- Ihre Markierung bei Position 1-2 | Hinzugefügt am Montag, 1. Januar 2024 10:00:00\n\nText\n==========\n'
    const buffer = Buffer.from(entry.repeat(150_000))
    await page.goto('/')
    await page.locator('input[type=file]').setInputFiles({
      name: 'My Clippings.txt',
      mimeType: 'text/plain',
      buffer,
    })
    const progress = page.getByTestId('import-progress')
    await expect(progress).toBeVisible()
    await expect(progress.getByRole('progressbar')).toBeVisible()
    await expect(page.getByTestId('skeleton')).toBeVisible()
    await expect(page.getByTestId('summary')).toContainText('1 Buch', { timeout: 60_000 })
    await expect(progress).toHaveCount(0)
  })
})

test.describe('Druckansicht', () => {
  test('blendet Navigation und Bedienelemente beim Drucken aus', async ({ page }) => {
    await loadSample(page)
    await page.getByTestId('book-list').getByRole('link').first().click()
    await expect(page.getByTestId('print')).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('.app-header')).toBeHidden()
    await expect(page.getByTestId('print')).toBeHidden()
    await expect(page.getByTestId('download-md')).toBeHidden()
    await expect(page.getByTestId('next-book')).toBeHidden()
    await expect(page.getByTestId('book-title')).toBeVisible()
    await expect(page.getByTestId('clipping').first()).toBeVisible()
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    expect(bg).toBe('rgb(255, 255, 255)')
    await page.emulateMedia({ media: 'screen' })
    await expect(page.getByTestId('print')).toBeVisible()
  })

  test('der Druckknopf ruft den Druckdialog auf', async ({ page }) => {
    await page.addInitScript(() => {
      ;(window as unknown as { printed: number }).printed = 0
      window.print = () => ((window as unknown as { printed: number }).printed += 1)
    })
    await loadSample(page)
    await page.getByTestId('book-list').getByRole('link').first().click()
    await page.getByTestId('print').click()
    expect(await page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1)
  })
})
