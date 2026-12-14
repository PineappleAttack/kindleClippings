import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import BookCover from '../BookCover.vue'
import { clearBookInfoCache } from '@/composables/useBookInfo'
import { usePreferences } from '@/composables/usePreferences'

const { prefs } = usePreferences()

describe('BookCover', () => {
  beforeEach(() => {
    localStorage.clear()
    clearBookInfoCache()
    prefs.fetchCovers = false
  })
  afterEach(() => vi.unstubAllGlobals())

  it('zeigt den Platzhalter und stellt ohne Zustimmung keine Anfragen', async () => {
    const fetchMock = vi.fn<() => void>()
    vi.stubGlobal('fetch', fetchMock)
    const wrapper = mount(BookCover, { props: { title: 'Die Verwandlung', author: 'Franz Kafka' } })
    await flushPromises()
    expect(wrapper.text()).toBe('DV')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('lädt mit Zustimmung das Cover und fällt bei einem Bildfehler auf den Platzhalter zurück', async () => {
    const fetchMock = vi.fn<() => Promise<Response>>(() =>
      Promise.resolve(new Response(JSON.stringify({ docs: [{ cover_i: 99 }] }))),
    )
    vi.stubGlobal('fetch', fetchMock)
    prefs.fetchCovers = true
    const wrapper = mount(BookCover, { props: { title: 'Die Verwandlung', author: 'Franz Kafka' } })
    await flushPromises()

    const img = wrapper.find('img')
    expect(img.attributes('src')).toBe('https://covers.openlibrary.org/b/id/99-M.jpg?default=false')
    expect(img.attributes('referrerpolicy')).toBe('no-referrer')
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await img.trigger('error')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toBe('DV')
  })

  it('bleibt beim Platzhalter, wenn Open Library das Buch nicht kennt', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify({ docs: [] })))),
    )
    prefs.fetchCovers = true
    const wrapper = mount(BookCover, { props: { title: 'Unbekannt' } })
    await flushPromises()
    expect(wrapper.find('img').exists()).toBe(false)
  })
})
