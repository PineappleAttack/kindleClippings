import { describe, expect, it, vi } from 'vitest'
import {
  coverUrl,
  fetchBookInfo,
  mainTitle,
  parseSearchResponse,
  searchUrl,
  type FetchLike,
} from '../openLibrary'

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }))

describe('searchUrl', () => {
  it('kodiert Titel und Autor und verlangt nur nötige Felder', () => {
    const url = new URL(searchUrl('Faust & Gretchen', 'Johann Wolfgang von Goethe'))
    expect(url.origin).toBe('https://openlibrary.org')
    expect(url.pathname).toBe('/search.json')
    expect(url.searchParams.get('title')).toBe('Faust & Gretchen')
    expect(url.searchParams.get('author')).toBe('Johann Wolfgang von Goethe')
    expect(url.searchParams.get('fields')).toContain('cover_i')
  })

  it('lässt den Autor weg, wenn es keinen gibt', () => {
    expect(new URL(searchUrl('Faust')).searchParams.has('author')).toBe(false)
  })
})

describe('coverUrl', () => {
  it('zeigt auf covers.openlibrary.org und meldet fehlende Cover als 404', () => {
    expect(coverUrl(42)).toBe('https://covers.openlibrary.org/b/id/42-M.jpg?default=false')
  })
})

describe('parseSearchResponse', () => {
  it('bevorzugt einen Treffer mit Cover und übernimmt Jahr, Seiten und Schlagwörter', () => {
    const info = parseSearchResponse({
      docs: [
        { title: 'Ohne Cover', first_publish_year: 1900 },
        {
          title: 'Mit Cover',
          cover_i: 77,
          first_publish_year: 1808,
          number_of_pages_median: 464,
          subject: ['Drama', 'Drama', 'Faust', 'Germany', 'Poetry', 'Devil', 'x'.repeat(80)],
        },
      ],
    })
    expect(info).toEqual({
      coverId: 77,
      year: 1808,
      pages: 464,
      subjects: ['Drama', 'Faust', 'Germany', 'Poetry'],
    })
  })

  it('fällt auf den ersten Treffer zurück, wenn kein Cover da ist', () => {
    expect(parseSearchResponse({ docs: [{ first_publish_year: 1900 }] })).toEqual({
      year: 1900,
      subjects: [],
    })
  })

  it('gibt null bei leeren oder unbrauchbaren Antworten zurück', () => {
    expect(parseSearchResponse({ docs: [] })).toBeNull()
    expect(parseSearchResponse({})).toBeNull()
    expect(parseSearchResponse(null)).toBeNull()
    expect(parseSearchResponse('x')).toBeNull()
    expect(parseSearchResponse({ docs: [null, 5] })).toBeNull()
  })

  it('verwirft Felder mit falschem Typ', () => {
    expect(
      parseSearchResponse({
        docs: [
          { cover_i: '12', first_publish_year: -1, number_of_pages_median: 1.5, subject: 'x' },
        ],
      }),
    ).toEqual({ subjects: [] })
  })
})

describe('mainTitle', () => {
  it('schneidet Untertitel ab', () => {
    expect(mainTitle('Moby Dick: or, the White Whale')).toBe('Moby Dick')
    expect(mainTitle('Faust')).toBe('Faust')
  })
})

describe('fetchBookInfo', () => {
  it('sucht mit Titel und Autor', async () => {
    const fetchMock = vi.fn<FetchLike>(() => json({ docs: [{ cover_i: 5, subject: [] }] }))
    const info = await fetchBookInfo('Faust', 'Goethe', fetchMock)
    expect(info?.coverId).toBe(5)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]![0]).toContain('title=Faust')
  })

  it('versucht es ohne Untertitel erneut, wenn nichts gefunden wurde', async () => {
    const fetchMock = vi
      .fn<FetchLike>()
      .mockImplementationOnce(() => json({ docs: [] }))
      .mockImplementationOnce(() => json({ docs: [{ cover_i: 9 }] }))
    const info = await fetchBookInfo('Moby Dick: or, the White Whale', 'Melville', fetchMock)
    expect(info?.coverId).toBe(9)
    expect(new URL(fetchMock.mock.calls[1]![0]).searchParams.get('title')).toBe('Moby Dick')
  })

  it('gibt null zurück, wenn es auch danach keinen Treffer gibt', async () => {
    const fetchMock = vi.fn<FetchLike>(() => json({ docs: [] }))
    expect(await fetchBookInfo('Unbekannt', undefined, fetchMock)).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('wirft bei HTTP-Fehlern und Netzwerkfehlern', async () => {
    await expect(fetchBookInfo('Faust', undefined, () => json({}, 503))).rejects.toThrow('503')
    await expect(
      fetchBookInfo('Faust', undefined, () => Promise.reject(new TypeError('Failed to fetch'))),
    ).rejects.toThrow('Failed to fetch')
  })
})
