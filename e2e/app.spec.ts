import { expect, test } from '@playwright/test'
import { DE_FILE, bookTitles, loadSample, uploadFile } from './helpers'

test.describe('Start und Datei laden', () => {
  test('zeigt die Anleitung, bevor eine Datei geladen ist', async ({ page }) => {
    await page.goto('/')
    await expect(
      page
        .getByRole('heading', { name: 'Kindle Clippings' })
        .or(page.getByText('Kindle Clippings').first()),
    ).toBeVisible()
    await expect(page.getByText('Kindle per USB-Kabel')).toBeVisible()
    await expect(page.getByText('My Clippings.txt hier ablegen')).toBeVisible()
    await expect(page.getByTestId('load-sample')).toBeVisible()
  })

  test('lädt Beispieldaten ohne sie zu speichern', async ({ page }) => {
    await loadSample(page)
    await expect(page.getByText('Das sind Beispieldaten')).toBeVisible()
    await page.reload()
    await expect(page.getByText('Kindle per USB-Kabel')).toBeVisible()
  })

  test('liest eine deutsche Datei und merkt sie sich', async ({ page }) => {
    await page.goto('/')
    await uploadFile(page, DE_FILE)
    await expect(page.getByTestId('summary')).toContainText('3 Bücher')
    await expect(page.getByTestId('summary')).toContainText('de.txt')
    await expect(bookTitles(page)).toHaveText([
      'Die Verwandlung',
      'Faust',
      'Moby Dick: or, the White Whale',
    ])

    await page.reload()
    await expect(page.getByTestId('summary')).toContainText('3 Bücher')
  })

  test('„Daten löschen“ räumt auf', async ({ page }) => {
    await page.goto('/')
    await uploadFile(page, DE_FILE)
    await page.getByTestId('clear').click()
    await expect(page.getByText('My Clippings.txt hier ablegen')).toBeVisible()
    await page.reload()
    await expect(page.getByText('My Clippings.txt hier ablegen')).toBeVisible()
  })

  test('meldet eine Datei ohne Kindle-Einträge', async ({ page }) => {
    await page.goto('/')
    await page.locator('input[type=file]').setInputFiles({
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Das ist keine Clippings-Datei.\nNur ein paar Zeilen.'),
    })
    await expect(page.getByRole('alert')).toContainText('keine Kindle-Einträge')
  })
})

test.describe('Bücherliste', () => {
  test('bereinigt Titel und Autoren', async ({ page }) => {
    await loadSample(page)
    await expect(bookTitles(page)).toContainText(['Die Verwandlung', 'The Time Machine'])
    await expect(page.getByTestId('book-list').getByText('Franz Kafka')).toBeVisible()
    await expect(page.getByText('.mobi')).toHaveCount(0)
    await expect(page.getByText('German Edition')).toHaveCount(0)
  })

  test('sortiert nach Titel, Autor, Anzahl und Datum und merkt sich die Wahl', async ({ page }) => {
    await loadSample(page)
    const sort = page.getByTestId('sort')

    await expect(bookTitles(page).first()).toHaveText('Die Verwandlung')
    await sort.selectOption('author')
    await expect(bookTitles(page).first()).toHaveText('Pride and Prejudice') // Austen
    await sort.selectOption('count')
    await expect(bookTitles(page).first()).toHaveText('Faust')
    await sort.selectOption('recent')
    await expect(bookTitles(page).first()).toHaveText('Die Verwandlung')

    await sort.selectOption('count')
    await page.reload()
    await page.getByTestId('load-sample').click()
    await expect(page.getByTestId('sort')).toHaveValue('count')
    await expect(bookTitles(page).first()).toHaveText('Faust')
  })

  test('zeigt ein zufälliges Zitat und kann es wechseln', async ({ page }) => {
    await loadSample(page)
    const quote = page.getByTestId('random-quote')
    await expect(quote).toBeVisible()
    await expect(quote.locator('blockquote')).not.toBeEmpty()
    const seen = new Set<string>()
    for (let i = 0; i < 12; i++) {
      seen.add((await quote.locator('blockquote').textContent()) ?? '')
      await page.getByTestId('new-quote').click()
    }
    expect(seen.size).toBeGreaterThan(1)
  })
})

test.describe('Suche', () => {
  test('findet Markierungen in allen Büchern und hebt Treffer hervor', async ({ page }) => {
    await loadSample(page)
    await page.getByTestId('search').fill('ishmael')

    await expect(page.getByTestId('hits-title')).toContainText('(1)')
    const card = page.getByTestId('clipping')
    await expect(card).toHaveCount(1)
    await expect(card.locator('mark')).toHaveText('Ishmael')
    await expect(page.getByTestId('random-quote')).toHaveCount(0)
  })

  test('verlangt alle Suchbegriffe und findet auch Notizen', async ({ page }) => {
    await loadSample(page)
    const search = page.getByTestId('search')
    await search.fill('single wife')
    await expect(page.getByTestId('hits-title')).toContainText('(1)')
    await search.fill('single ishmael')
    await expect(page.getByTestId('no-results')).toContainText('Keine Treffer für „single ishmael“')
    await search.fill('berühmteste')
    await expect(page.getByTestId('hits-title')).toContainText('(1)')
  })

  test('filtert auch die Bücherliste nach Titel und Autor', async ({ page }) => {
    await loadSample(page)
    await page.getByTestId('search').fill('goethe')
    await expect(bookTitles(page)).toHaveText(['Faust'])
    await page.getByTestId('search').fill('gibtesnicht')
    await expect(page.getByTestId('no-results')).toBeVisible()
  })

  test('springt vom Treffer ins Buch und markiert den Begriff dort', async ({ page }) => {
    await loadSample(page)
    await page.getByTestId('search').fill('spleen')
    await page.getByTestId('clipping').getByRole('link').click()
    await expect(page).toHaveURL(/#\/buch\/moby-dick/)
    await expect(page.getByTestId('book-title')).toHaveText('Moby Dick: or, the White Whale')
    await expect(page.locator('main mark')).toHaveText('spleen')
  })
})

test.describe('Buchansicht', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] })

  async function openFaust(page: import('@playwright/test').Page) {
    await loadSample(page)
    await page.getByRole('link', { name: /Faust/ }).first().click()
    await expect(page.getByTestId('book-title')).toHaveText('Faust')
  }

  test('zeigt Einträge nach Position mit Notizen und Typfilter', async ({ page }) => {
    await openFaust(page)
    const cards = page.getByTestId('clipping')
    await expect(cards).toHaveCount(3)
    await expect(cards.first()).toContainText('Da steh ich nun')
    await expect(cards.first()).toContainText('Der Anfang von Fausts Monolog.')
    await expect(cards.first()).toContainText('Seite 12 · Position 120–122')

    await page.getByRole('button', { name: /Lesezeichen \(1\)/ }).click()
    await expect(cards).toHaveCount(1)
    await page.getByRole('button', { name: /Alle \(3\)/ }).click()
    await expect(cards).toHaveCount(3)
  })

  test('kopiert ein Zitat mit Quelle', async ({ page }) => {
    await openFaust(page)
    await page.getByTestId('clipping').first().getByRole('button', { name: 'Kopieren' }).click()
    await expect(page.getByText('Kopiert ✓')).toBeVisible()
    const text = await page.evaluate(() => navigator.clipboard.readText())
    expect(text).toContain('„Da steh ich nun, ich armer Tor!')
    expect(text).toContain('— Faust – Johann Wolfgang von Goethe (Seite 12 · Position 120–122)')
  })

  test('kopiert das Buch als Markdown', async ({ page }) => {
    await openFaust(page)
    await page.getByRole('button', { name: 'Als Markdown kopieren' }).click()
    const text = await page.evaluate(() => navigator.clipboard.readText())
    expect(text).toMatch(/^# Faust\n\n\*Johann Wolfgang von Goethe\*/)
    expect(text).toContain('> Zwei Seelen wohnen, ach! in meiner Brust.')
  })

  test('lädt das Buch als .md-Datei herunter', async ({ page }) => {
    await openFaust(page)
    const download = page.waitForEvent('download')
    await page.getByTestId('download-md').click()
    expect((await download).suggestedFilename()).toBe('Faust.md')
  })

  test('wechselt per Link und Pfeiltasten zwischen Büchern', async ({ page }) => {
    await openFaust(page)
    await page.getByTestId('next-book').click()
    await expect(page.getByTestId('book-title')).toHaveText('Moby Dick: or, the White Whale')

    await page.keyboard.press('ArrowLeft')
    await expect(page.getByTestId('book-title')).toHaveText('Faust')
    await page.keyboard.press('ArrowLeft')
    await expect(page.getByTestId('book-title')).toHaveText('Die Verwandlung')
    await expect(page.getByTestId('prev-book')).toHaveCount(0)
  })

  test('folgt der gewählten Sortierung beim Blättern', async ({ page }) => {
    await loadSample(page)
    await page.getByTestId('sort').selectOption('count')
    await page
      .getByRole('link', { name: /^Faust/ })
      .first()
      .click()
    await expect(page.getByTestId('prev-book')).toHaveCount(0)
    await page.getByTestId('next-book').click()
    await expect(page.getByTestId('book-title')).toHaveText('Moby Dick: or, the White Whale')
  })

  test('zeigt einen Hinweis, wenn nach einem Reload keine Daten da sind', async ({ page }) => {
    await openFaust(page)
    await page.reload()
    await expect(page.getByText('Dieses Buch ist nicht geladen')).toBeVisible()
  })
})

test.describe('Darstellung', () => {
  test('wechselt zwischen Automatisch, Hell und Dunkel und merkt es sich', async ({ page }) => {
    await page.goto('/')
    const html = page.locator('html')
    const toggle = page.getByTestId('theme-toggle')

    await expect(html).not.toHaveAttribute('data-theme', /.+/)
    await toggle.click()
    await expect(html).toHaveAttribute('data-theme', 'light')
    await toggle.click()
    await expect(html).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(28, 27, 25)')

    await page.reload()
    await expect(html).toHaveAttribute('data-theme', 'dark')
    await toggle.click()
    await expect(html).not.toHaveAttribute('data-theme', /.+/)
  })

  test('folgt im Modus „Automatisch“ der Systemeinstellung', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/')
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(28, 27, 25)')
    await page.emulateMedia({ colorScheme: 'light' })
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(253, 252, 249)')
  })

  test('ändert die Schriftgröße in drei Stufen und merkt sie sich', async ({ page }) => {
    await page.goto('/')
    const size = () => page.evaluate(() => getComputedStyle(document.documentElement).fontSize)
    const smaller = page.getByTestId('font-smaller')
    const larger = page.getByTestId('font-larger')

    expect(await size()).toBe('16px')
    await expect(smaller).toBeDisabled()
    await larger.click()
    expect(await size()).toBe('18.4px')
    await larger.click()
    expect(await size()).toBe('20.8px')
    await expect(larger).toBeDisabled()

    await page.reload()
    expect(await size()).toBe('20.8px')
    await smaller.click()
    expect(await size()).toBe('18.4px')
  })
})

test('hat keine Konsolenfehler im normalen Ablauf', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await loadSample(page)
  await page.getByTestId('search').fill('the')
  await page.getByTestId('search').fill('')
  await page
    .getByRole('link', { name: /Pride and Prejudice/ })
    .first()
    .click()
  await page.getByTestId('next-book').click()
  expect(errors).toEqual([])
})
