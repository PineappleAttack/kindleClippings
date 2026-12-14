import { computed, ref } from 'vue'
import { de, type MessageKey } from './de'
import { en } from './en'

export type Locale = 'de' | 'en'
export const LOCALES: readonly Locale[] = ['de', 'en']

const STORAGE_KEY = 'kindle-clippings:locale'

const catalogs: Record<Locale, Record<MessageKey, Message>> = { de, en }

/** Text mit {Platzhaltern} oder Singular/Plural-Paar [eins, mehr]. */
export type Message = string | readonly [one: string, other: string]

const INTL_LOCALE: Record<Locale, string> = { de: 'de-DE', en: 'en-GB' }

function isLocale(value: unknown): value is Locale {
  return value === 'de' || value === 'en'
}

/** Gespeicherte Auswahl, sonst die Browsersprache (Deutsch nur bei "de", sonst Englisch). */
export function detectLocale(): Locale {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (isLocale(stored)) return stored
  } catch {
    // Kein Zugriff auf localStorage: Browsersprache verwenden.
  }
  const languages = typeof navigator === 'undefined' ? [] : (navigator.languages ?? [])
  const first = languages[0] ?? (typeof navigator === 'undefined' ? '' : navigator.language)
  return /^de(-|$)/i.test(first ?? '') ? 'de' : 'en'
}

const current = ref<Locale>(detectLocale())

export const locale = computed(() => current.value)
export const intlLocale = computed(() => INTL_LOCALE[current.value])

function applyDocumentLanguage() {
  if (typeof document !== 'undefined') document.documentElement.lang = current.value
}

export function setLocale(next: Locale, persist = true) {
  current.value = next
  applyDocumentLanguage()
  if (!persist) return
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // Auswahl gilt nur für diese Sitzung.
  }
}

/** Setzt <html lang> passend zur erkannten Sprache. Einmal beim Start aufrufen. */
export function initI18n() {
  applyDocumentLanguage()
}

type Params = Record<string, string | number>

function interpolate(text: string, params?: Params): string {
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name]
    return value === undefined ? match : String(value)
  })
}

/** Übersetzt einen Schlüssel. Bei Plural-Texten entscheidet `params.n`. */
export function t(key: MessageKey, params?: Params): string {
  const message = catalogs[current.value][key] ?? catalogs.de[key] ?? key
  if (typeof message === 'string') return interpolate(message, params)
  const n = Number(params?.n ?? 0)
  const category = new Intl.PluralRules(INTL_LOCALE[current.value]).select(n)
  const text = category === 'one' ? message[0] : message[1]
  return interpolate(
    text,
    params && 'n' in params
      ? { ...params, n: n.toLocaleString(INTL_LOCALE[current.value]) }
      : params,
  )
}

export function useI18n() {
  return { t, locale, intlLocale, setLocale }
}

export type { MessageKey }
