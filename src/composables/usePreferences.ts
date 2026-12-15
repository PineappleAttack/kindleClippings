import { reactive, watch } from 'vue'
import { CLIPPING_GROUPINGS, type ClippingGrouping } from '@/lib/group'
import { SORT_KEYS, type SortKey } from '@/lib/sort'

export type BookView = 'cards' | 'list'

export const THEME_MODES = ['system', 'light', 'dark'] as const
export type ThemeMode = (typeof THEME_MODES)[number]
export const FONT_SIZES = [100, 115, 130] as const

interface Preferences {
  theme: ThemeMode
  /** Index in FONT_SIZES */
  fontStep: number
  sort: SortKey
  /** Darstellung der Bücherliste. */
  bookView: BookView
  groupByAuthor: boolean
  /** Gliederung der Einträge in der Buchansicht ('auto' = je nach Buch). */
  grouping: ClippingGrouping
  /** Cover und Infos von Open Library laden (sendet Titel und Autor dorthin). Standardmäßig aus. */
  fetchCovers: boolean
}

const STORAGE_KEY = 'kindle-clippings:prefs'
const defaults: Preferences = {
  theme: 'system',
  fontStep: 0,
  sort: 'title',
  bookView: 'cards',
  groupByAuthor: false,
  grouping: 'auto',
  fetchCovers: false,
}

function read(): Preferences {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<Preferences>
    return {
      theme: THEME_MODES.includes(raw.theme as ThemeMode) ? raw.theme! : defaults.theme,
      fontStep:
        Number.isInteger(raw.fontStep) && raw.fontStep! >= 0 && raw.fontStep! < FONT_SIZES.length
          ? raw.fontStep!
          : defaults.fontStep,
      sort: SORT_KEYS.includes(raw.sort as SortKey) ? raw.sort! : defaults.sort,
      bookView: raw.bookView === 'list' ? 'list' : defaults.bookView,
      groupByAuthor: raw.groupByAuthor === true,
      grouping: CLIPPING_GROUPINGS.includes(raw.grouping as ClippingGrouping)
        ? raw.grouping!
        : defaults.grouping,
      fetchCovers: raw.fetchCovers === true,
    }
  } catch {
    return { ...defaults }
  }
}

const prefs = reactive<Preferences>(read())

function apply() {
  const root = document.documentElement
  if (prefs.theme === 'system') root.removeAttribute('data-theme')
  else root.dataset.theme = prefs.theme
  root.style.fontSize = `${FONT_SIZES[prefs.fontStep]}%`
}

let started = false

/** Wendet gespeicherte Einstellungen an und speichert jede Änderung. Einmal beim Start aufrufen. */
export function initPreferences() {
  if (started) return
  started = true
  watch(
    prefs,
    () => {
      apply()
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
      } catch {
        // Speichern nicht möglich: Einstellung gilt nur für diese Sitzung.
      }
    },
    { immediate: true, deep: true },
  )
}

export function usePreferences() {
  return {
    prefs,
    cycleTheme() {
      prefs.theme = THEME_MODES[(THEME_MODES.indexOf(prefs.theme) + 1) % THEME_MODES.length]!
    },
    changeFont(delta: 1 | -1) {
      prefs.fontStep = Math.min(FONT_SIZES.length - 1, Math.max(0, prefs.fontStep + delta))
    },
  }
}
