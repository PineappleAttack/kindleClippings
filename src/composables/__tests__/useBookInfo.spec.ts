import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'

const searchResponse = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }))

// Das Modul hält Zustand auf Modulebene, daher pro Test frisch laden.
async function load() {
  vi.resetModules()
  return import('../useBookInfo')
}

describe('useBookInfo', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('sucht einmal, speichert das Ergebnis und fragt danach nicht mehr an', async () => {
    const fetchMock = vi.fn<() => Promise<Response>>(() =>
      searchResponse({ docs: [{ cover_i: 7, subject: [] }] }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const { requestBookInfo, peekBookInfo } = await load()

    expect(requestBookInfo('Faust', 'Goethe')).toBeUndefined()
    requestBookInfo('Faust', 'Goethe') // läuft bereits, keine zweite Anfrage
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(peekBookInfo('Faust', 'Goethe')?.coverId).toBe(7)

    // Nach einem Neuladen der Seite kommt es aus localStorage.
    const second = await load()
    expect(second.requestBookInfo('Faust', 'Goethe')?.coverId).toBe(7)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('merkt sich auch "nicht gefunden"', async () => {
    const fetchMock = vi.fn<() => Promise<Response>>(() => searchResponse({ docs: [] }))
    vi.stubGlobal('fetch', fetchMock)
    const { requestBookInfo, peekBookInfo } = await load()
    requestBookInfo('Unbekannt')
    await flushPromises()
    expect(peekBookInfo('Unbekannt')).toBeNull()
    const calls = fetchMock.mock.calls.length
    requestBookInfo('Unbekannt')
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(calls)
  })

  it('speichert Fehler nicht, meldet sie und pausiert weitere Anfragen', async () => {
    const fetchMock = vi.fn<() => Promise<Response>>(() => searchResponse({}, 503))
    vi.stubGlobal('fetch', fetchMock)
    const { requestBookInfo, peekBookInfo, coverProblem } = await load()
    requestBookInfo('Faust')
    await flushPromises()
    expect(coverProblem.value).toBe('error')
    expect(peekBookInfo('Faust')).toBeUndefined()
    expect(localStorage.getItem('kindle-clippings:covers')).toBeNull()

    requestBookInfo('Anderes Buch') // Pause nach dem Fehler
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('stellt offline keine Anfragen', async () => {
    const fetchMock = vi.fn<() => void>()
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    const { requestBookInfo, coverProblem } = await load()
    expect(requestBookInfo('Faust')).toBeUndefined()
    await flushPromises()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(coverProblem.value).toBe('offline')
  })

  it('setzt beim Wiederkehren der Verbindung zurück und löst einen neuen Versuch aus', async () => {
    vi.stubGlobal('fetch', vi.fn<() => void>())
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    const { requestBookInfo, coverProblem, retryTick } = await load()
    requestBookInfo('Faust')
    const before = retryTick.value
    onLine.mockReturnValue(true)
    window.dispatchEvent(new Event('online'))
    expect(coverProblem.value).toBeNull()
    expect(retryTick.value).toBe(before + 1)
  })

  it('leert den Zwischenspeicher', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => searchResponse({ docs: [{ cover_i: 1 }] })),
    )
    const { requestBookInfo, peekBookInfo, clearBookInfoCache } = await load()
    requestBookInfo('Faust')
    await flushPromises()
    expect(localStorage.getItem('kindle-clippings:covers')).not.toBeNull()
    clearBookInfoCache()
    expect(localStorage.getItem('kindle-clippings:covers')).toBeNull()
    expect(peekBookInfo('Faust')).toBeUndefined()
  })
})
