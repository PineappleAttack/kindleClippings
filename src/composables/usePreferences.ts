import { reactive, watch } from 'vue'
import type { ClippingGrouping } from '@/lib/group'
import type { SortKey } from '@/lib/sort'

export type BookView = 'cards' | 'list'

export type ThemeMode = 'system' | 'light' | 'dark'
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
      theme: ['system', 'light', 'dark'].includes(raw.theme as string)
        ? raw.theme!
        : defaults.theme,
      fontStep:
        Number.isInteger(raw.fontStep) && raw.fontStep! >= 0 && raw.fontStep! < FONT_SIZES.length
          ? raw.fontStep!
          : defaults.fontStep,
      sort: ['title', 'author', 'count', 'recent'].includes(raw.sort as string)
        ? raw.sort!
        : defaults.sort,
      bookView: raw.bookView === 'list' ? 'list' : defaults.bookView,
      groupByAuthor: raw.groupByAuthor === true,
      grouping: ['auto', 'month', 'position', 'none'].includes(raw.grouping as string)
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
  const themes: ThemeMode[] = ['system', 'light', 'dark']
  return {
    prefs,
    cycleTheme() {
      prefs.theme = themes[(themes.indexOf(prefs.theme) + 1) % themes.length]!
    },
    changeFont(delta: 1 | -1) {
      prefs.fontStep = Math.min(FONT_SIZES.length - 1, Math.max(0, prefs.fontStep + delta))
    },
  }
}
