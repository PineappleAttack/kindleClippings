import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { de } from '../de'
import { en } from '../en'
import { detectLocale, locale, setLocale, t } from '../index'

function setBrowserLanguages(languages: string[]) {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages)
  vi.spyOn(navigator, 'language', 'get').mockReturnValue(languages[0] ?? '')
}

describe('Sprachwahl', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => {
    vi.restoreAllMocks()
    setLocale('de', false)
  })

  it('nimmt Deutsch bei deutscher Browsersprache, sonst Englisch', () => {
    setBrowserLanguages(['de-AT', 'en'])
    expect(detectLocale()).toBe('de')
    setBrowserLanguages(['de'])
    expect(detectLocale()).toBe('de')
    setBrowserLanguages(['en-US'])
    expect(detectLocale()).toBe('en')
    setBrowserLanguages(['fr-FR', 'de'])
    expect(detectLocale()).toBe('en')
    setBrowserLanguages([])
    expect(detectLocale()).toBe('en')
  })

  it('bevorzugt die gespeicherte Auswahl vor der Browsersprache', () => {
    setBrowserLanguages(['de-DE'])
    localStorage.setItem('kindle-clippings:locale', 'en')
    expect(detectLocale()).toBe('en')
  })

  it('ignoriert ungültige gespeicherte Werte', () => {
    setBrowserLanguages(['de-DE'])
    localStorage.setItem('kindle-clippings:locale', 'klingon')
    expect(detectLocale()).toBe('de')
  })

  it('speichert die Auswahl und setzt <html lang>', () => {
    setLocale('en')
    expect(locale.value).toBe('en')
    expect(localStorage.getItem('kindle-clippings:locale')).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    setLocale('de')
    expect(document.documentElement.lang).toBe('de')
  })

  it('merkt sich die Auswahl nicht, wenn persist false ist', () => {
    setLocale('en', false)
    expect(localStorage.getItem('kindle-clippings:locale')).toBeNull()
  })
})

describe('Übersetzen', () => {
  afterEach(() => setLocale('de', false))

  it('übersetzt in beide Sprachen und ersetzt Platzhalter', () => {
    setLocale('de', false)
    expect(t('position.page', { page: 12 })).toBe('Seite 12')
    setLocale('en', false)
    expect(t('position.page', { page: 12 })).toBe('Page 12')
  })

  it('wählt Singular und Plural pro Sprache und formatiert die Zahl', () => {
    setLocale('de', false)
    expect(t('count.books', { n: 1 })).toBe('1 Buch')
    expect(t('count.books', { n: 2 })).toBe('2 Bücher')
    expect(t('count.clippings', { n: 1234 })).toBe('1.234 Einträge')
    setLocale('en', false)
    expect(t('count.books', { n: 1 })).toBe('1 book')
    expect(t('count.books', { n: 0 })).toBe('0 books')
    expect(t('count.clippings', { n: 1234 })).toBe('1,234 entries')
  })

  it('lässt unbekannte Platzhalter stehen', () => {
    expect(t('position.page')).toBe('Seite {page}')
  })

  it('hat in beiden Sprachen dieselben Schlüssel und Platzhalter', () => {
    const placeholders = (m: string | readonly string[]) =>
      [
        ...new Set(
          [m]
            .flat()
            .join(' ')
            .match(/\{\w+\}/g) ?? [],
        ),
      ].sort()
    expect(Object.keys(en).sort()).toEqual(Object.keys(de).sort())
    for (const key of Object.keys(de) as (keyof typeof de)[]) {
      expect(placeholders(en[key])).toEqual(placeholders(de[key]))
      expect(typeof en[key] === 'string').toBe(typeof de[key] === 'string')
    }
  })
})
