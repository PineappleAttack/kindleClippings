import { expect, test } from '@playwright/test'
import { bookTitles, loadSample } from './helpers'

test.describe('Sprache nach Browsersprache', () => {
  test.use({ locale: 'en-US' })

  test('zeigt bei englischem Browser die englische Oberfläche', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByText('Drop My Clippings.txt here')).toBeVisible()
    await expect(page.getByText('Connect your Kindle')).toBeVisible()
    await expect(page.getByTestId('lang-toggle')).toContainText('EN')
  })
})

test.describe('Deutsch als Standard', () => {
  test.use({ locale: 'de-AT' })

  test('zeigt bei deutschem Browser (auch de-AT) die deutsche Oberfläche', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'de')
    await expect(page.getByText('My Clippings.txt hier ablegen')).toBeVisible()
  })
})

test.describe('Sprache umschalten', () => {
  test('wechselt sofort, übersetzt alle Bereiche und merkt sich die Wahl', async ({ page }) => {
    await loadSample(page)
    const toggle = page.getByTestId('lang-toggle')
    await expect(toggle).toContainText('DE')

    await toggle.click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(toggle).toContainText('EN')
    await expect(page.getByTestId('summary')).toContainText('5 books · ')
    await expect(page.getByTestId('summary')).toContainText('from sample data')
    await expect(page.getByTestId('search')).toHaveAttribute(
      'placeholder',
      'Search highlights and books',
    )
    await expect(page.getByTestId('theme-toggle')).toContainText('Automatic')
    await expect(page.getByText('This is sample data.')).toBeVisible()
    await expect(page.getByTestId('sort').locator('option').first()).toHaveText('Title')

    // Buchtitel und Zitate bleiben unübersetzt.
    await expect(bookTitles(page).first()).toHaveText('Die Verwandlung')

    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByText('Drop My Clippings.txt here')).toBeVisible()
  })

  test('übersetzt Buchansicht, Typen, Positionen, Gruppen und Kopiertext', async ({ page }) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    await loadSample(page)
    await page.getByTestId('lang-toggle').click()
    await page.getByRole('link', { name: /Faust/ }).first().click()

    await expect(page.getByRole('link', { name: '← All books' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Bookmark \(1\)/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /Highlight \(2\)/ })).toBeVisible()
    await expect(page.getByTestId('clipping').first()).toContainText('Page 12 · Location 120–122')
    await expect(page.getByTestId('clipping').first()).toContainText('Note')
    await expect(page.getByRole('button', { name: 'Copy as Markdown' })).toBeVisible()
    await expect(page.getByTestId('next-book')).toContainText('Next book →')

    await page.getByTestId('clipping').first().getByRole('button', { name: 'Copy' }).click()
    await expect(page.getByText('Copied ✓')).toBeVisible()
    const text = await page.evaluate(() => navigator.clipboard.readText())
    expect(text).toContain('Note: Der Anfang von Fausts Monolog.')
    expect(text).toContain('(Page 12 · Location 120–122)')

    await page.getByTestId('group-position').click()
    await expect(page.getByTestId('group-heading').first()).toContainText('Location 100–199')
  })

  test('Wechsel zurück auf Deutsch funktioniert und hinterlässt keine Konsolenfehler', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await loadSample(page)
    await page.getByTestId('lang-toggle').click()
    await page.getByTestId('lang-toggle').click()
    await expect(page.getByTestId('summary')).toContainText('5 Bücher')
    expect(errors).toEqual([])
  })
})
