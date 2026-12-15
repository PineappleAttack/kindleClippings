import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { DE_FILE, EN_FILE, bookTitles, uploadFile } from './helpers'

test.describe('Bibliothek speichern und zusammenführen', () => {
  test('fügt eine weitere Datei hinzu und merkt sich das Ergebnis', async ({ page }) => {
    await page.goto('/')
    await uploadFile(page, DE_FILE)
    await expect(page.getByTestId('summary')).toContainText('3 Bücher')

    await page.getByTestId('merge-file').locator('input[type=file]').setInputFiles(EN_FILE)
    await expect(page.getByTestId('summary')).toContainText('6 Bücher')
    await expect(page.getByTestId('merge-result')).toContainText('neue Einträge hinzugefügt')

    // Dieselbe Datei noch einmal: nichts Neues.
    await page.getByTestId('merge-file').locator('input[type=file]').setInputFiles(EN_FILE)
    await expect(page.getByTestId('merge-result')).toContainText('Keine neuen Einträge')
    await expect(page.getByTestId('summary')).toContainText('6 Bücher')

    await page.reload()
    await expect(page.getByTestId('summary')).toContainText('6 Bücher')
  })

  test('ersetzt die Bibliothek mit „Andere Datei laden“', async ({ page }) => {
    await page.goto('/')
    await uploadFile(page, DE_FILE)
    await expect(page.getByTestId('summary')).toContainText('3 Bücher')
    await page.getByTestId('replace-file').locator('input[type=file]').setInputFiles(EN_FILE)
    await expect(page.getByTestId('summary')).toContainText('3 Bücher · 5 Einträge')
    await page.reload()
    await expect(page.getByTestId('summary')).toContainText('3 Bücher · 5 Einträge')
  })

  test('übernimmt eine früher in localStorage gespeicherte Datei', async ({ page }) => {
    const text = readFileSync(DE_FILE, 'utf8')
    await page.addInitScript(
      ([raw]) => {
        // Nur beim ersten Laden, damit der Test auch das Aufräumen prüfen kann.
        if (sessionStorage.getItem('seeded')) return
        sessionStorage.setItem('seeded', '1')
        localStorage.setItem('kindle-clippings:raw', raw!)
        localStorage.setItem('kindle-clippings:name', 'alt.txt')
      },
      [text],
    )
    await page.goto('/')
    await expect(page.getByTestId('summary')).toContainText('3 Bücher')
    await expect(page.getByTestId('summary')).toContainText('alt.txt')
    expect(await page.evaluate(() => localStorage.getItem('kindle-clippings:raw'))).toBeNull()

    await page.reload()
    await expect(bookTitles(page)).toHaveCount(3)
  })

  test('öffnet ein Buch direkt per Link nach dem Neuladen', async ({ page }) => {
    await page.goto('/')
    await uploadFile(page, DE_FILE)
    await page
      .getByRole('link', { name: /^Faust/ })
      .first()
      .click()
    await expect(page.getByTestId('book-title')).toHaveText('Faust')
    await page.reload()
    await expect(page.getByTestId('book-title')).toHaveText('Faust')
  })
})
