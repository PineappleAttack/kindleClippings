import { expect, test, type Page } from '@playwright/test'
import { loadSample } from './helpers'

// 1x1-PNG als Cover
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const CORS = { 'access-control-allow-origin': '*' }

interface Mock {
  searches: URL[]
  covers: string[]
}

/** Ersetzt Open Library vollständig; im Test gibt es keine echten externen Anfragen. */
async function mockOpenLibrary(
  page: Page,
  search: (url: URL) => { status: number; body?: unknown } | 'abort' = () => ({
    status: 200,
    body: {
      docs: [
        {
          cover_i: 4711,
          first_publish_year: 1808,
          number_of_pages_median: 464,
          subject: ['Drama', 'Faust (Legendary character)'],
        },
      ],
    },
  }),
  coverStatus = 200,
): Promise<Mock> {
  const mock: Mock = { searches: [], covers: [] }
  await page.route('https://openlibrary.org/**', async (route) => {
    const url = new URL(route.request().url())
    mock.searches.push(url)
    const answer = search(url)
    if (answer === 'abort') return route.abort('internetdisconnected')
    return route.fulfill({
      status: answer.status,
      headers: CORS,
      contentType: 'application/json',
      body: JSON.stringify(answer.body ?? {}),
    })
  })
  await page.route('https://covers.openlibrary.org/**', async (route) => {
    mock.covers.push(route.request().url())
    if (coverStatus !== 200) return route.fulfill({ status: coverStatus })
    return route.fulfill({ status: 200, contentType: 'image/png', body: PNG })
  })
  return mock
}

const covers = (page: Page) => page.getByTestId('book-list').getByTestId('cover-image')

test('ist standardmäßig aus, zeigt den Datenschutzhinweis und stellt keine externen Anfragen', async ({
  page,
}) => {
  const mock = await mockOpenLibrary(page)
  const external: string[] = []
  page.on('request', (r) => {
    if (!r.url().startsWith('http://localhost')) external.push(r.url())
  })
  await loadSample(page)
  await expect(page.getByTestId('fetch-covers')).not.toBeChecked()
  await expect(page.getByTestId('covers-note')).toContainText(
    'Titel und Autor deiner Bücher an openlibrary.org gesendet',
  )
  await page.getByRole('link', { name: /Faust/ }).first().click()
  await expect(page.getByTestId('book-title')).toHaveText('Faust')
  await page.waitForTimeout(300)
  expect(mock.searches).toHaveLength(0)
  expect(external).toEqual([])
  await expect(page.getByTestId('book-details')).toHaveCount(0)
})

test('lädt mit Zustimmung Cover und Details, ohne Konsolenfehler (CSP erlaubt nur Open Library)', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const mock = await mockOpenLibrary(page)
  await loadSample(page)
  await page.getByTestId('fetch-covers').check()

  await expect(covers(page)).toHaveCount(5)
  await expect(covers(page).first()).toHaveAttribute(
    'src',
    'https://covers.openlibrary.org/b/id/4711-M.jpg?default=false',
  )
  await expect(covers(page).first()).toHaveJSProperty('complete', true)
  expect(mock.searches.length).toBeGreaterThanOrEqual(5)
  const faust = mock.searches.find((u) => u.searchParams.get('title') === 'Faust')!
  expect(faust.searchParams.get('author')).toBe('Johann Wolfgang von Goethe')

  await page.getByRole('link', { name: /Faust/ }).first().click()
  const details = page.getByTestId('book-details')
  await expect(details).toContainText('1808')
  await expect(details).toContainText('464')
  await expect(details).toContainText('Drama')
  expect(errors).toEqual([])
})

test('merkt sich Ergebnisse im Browser und fragt nach einem Neuladen nicht erneut an', async ({
  page,
}) => {
  const mock = await mockOpenLibrary(page)
  await loadSample(page)
  await page.getByTestId('fetch-covers').check()
  await expect(covers(page)).toHaveCount(5)
  const requests = mock.searches.length

  await page.reload()
  await loadSample(page)
  await expect(page.getByTestId('fetch-covers')).toBeChecked()
  await expect(covers(page)).toHaveCount(5)
  expect(mock.searches).toHaveLength(requests)

  await page.getByTestId('clear-cover-cache').click()
  await expect(covers(page)).toHaveCount(5) // neu geladen
  expect(mock.searches.length).toBeGreaterThan(requests)
})

test('wieder ausschalten blendet Cover aus und hält weitere Anfragen an', async ({ page }) => {
  const mock = await mockOpenLibrary(page)
  await loadSample(page)
  await page.getByTestId('fetch-covers').check()
  await expect(covers(page)).toHaveCount(5)
  await page.getByTestId('fetch-covers').uncheck()
  await expect(covers(page)).toHaveCount(0)
  const requests = mock.searches.length
  await page.getByTestId('search').fill('faust')
  await page.waitForTimeout(200)
  expect(mock.searches).toHaveLength(requests)
})

test('fällt auf Platzhalter zurück, wenn Cover fehlen (404)', async ({ page }) => {
  await mockOpenLibrary(page, undefined, 404)
  await loadSample(page)
  await page.getByTestId('fetch-covers').check()
  await expect(covers(page)).toHaveCount(0)
  await expect(page.getByTestId('book-list').locator('.cover').first()).toContainText('DV')
  await expect(page.getByTestId('book-list').locator('.title')).toHaveCount(5)
})

test('zeigt bei unbekannten Büchern einfach Platzhalter', async ({ page }) => {
  await mockOpenLibrary(page, () => ({ status: 200, body: { docs: [] } }))
  await loadSample(page)
  await page.getByTestId('fetch-covers').check()
  await expect(page.getByTestId('covers-problem')).toHaveCount(0)
  await expect(covers(page)).toHaveCount(0)
})

test('meldet Serverfehler und bleibt bedienbar', async ({ page }) => {
  const mock = await mockOpenLibrary(page, () => ({ status: 503 }))
  await loadSample(page)
  await page.getByTestId('fetch-covers').check()
  await expect(page.getByTestId('covers-problem')).toContainText('nicht erreichbar')
  await expect(covers(page)).toHaveCount(0)
  // Nach dem Fehler wird nicht jedes Buch einzeln erneut angefragt.
  expect(mock.searches.length).toBeLessThanOrEqual(2)
  await page.getByTestId('search').fill('faust')
  await expect(page.getByTestId('hits-title')).toContainText('(')
})

test('behandelt Offline-Betrieb sauber und lädt nach der Rückkehr der Verbindung', async ({
  page,
  context,
}) => {
  const mock = await mockOpenLibrary(page)
  await loadSample(page)
  await context.setOffline(true)
  await page.getByTestId('fetch-covers').check()
  await expect(page.getByTestId('covers-problem')).toContainText('offline')
  expect(mock.searches).toHaveLength(0)
  await expect(page.getByTestId('book-list').locator('.cover')).toHaveCount(5)

  await context.setOffline(false)
  await expect(covers(page)).toHaveCount(5)
  await expect(page.getByTestId('covers-problem')).toHaveCount(0)
})

test('Auswahl bleibt nach dem Neuladen erhalten und der Hinweis ist auch auf Englisch da', async ({
  page,
}) => {
  await mockOpenLibrary(page)
  await loadSample(page)
  await page.getByTestId('fetch-covers').check()
  await page.getByTestId('lang-toggle').click()
  await expect(page.getByTestId('covers-note')).toContainText('sent to openlibrary.org')
  await page.reload()
  await page.getByTestId('load-sample').click()
  await expect(page.getByTestId('fetch-covers')).toBeChecked()
})
