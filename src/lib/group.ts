import { intlLocale, t } from '@/i18n'
import { collator, lastName, type SortKey } from './sort'
import type { Book, Clipping } from './types'

/** Schlüssel der Gruppe für Bücher ohne Autor. */
export const NO_AUTHOR_KEY = '__none__'

/** Konkrete Gliederungen der Buchansicht. */
export const RESOLVED_GROUPINGS = ['month', 'position', 'none'] as const
export type ResolvedGrouping = (typeof RESOLVED_GROUPINGS)[number]

/** Wählbare Gliederungen; 'auto' wählt je nach Buch eine der konkreten. */
export const CLIPPING_GROUPINGS = ['auto', ...RESOLVED_GROUPINGS] as const
export type ClippingGrouping = (typeof CLIPPING_GROUPINGS)[number]

export interface BookGroup {
  key: string
  /** Anzeigename des Autors (oder Platzhalter). */
  label: string
  books: Book[]
}

export interface ClippingGroup {
  key: string
  label: string
  clippings: Clipping[]
}

const formatMonth = (date: Date) =>
  new Intl.DateTimeFormat(intlLocale.value, { month: 'long', year: 'numeric' }).format(date)

/**
 * Gruppiert bereits sortierte Bücher nach Autor. Bei Sortierung nach Titel oder Autor stehen
 * die Gruppen alphabetisch (nach Nachname), sonst in der Reihenfolge ihres ersten Buchs.
 * Bücher ohne Autor bilden immer die letzte Gruppe.
 */
export function groupBooksByAuthor(sorted: readonly Book[], sort: SortKey): BookGroup[] {
  const map = new Map<string, BookGroup>()
  for (const book of sorted) {
    const key = book.displayAuthor ?? ''
    let group = map.get(key)
    if (!group) {
      group = { key: key || NO_AUTHOR_KEY, label: key || t('group.noAuthor'), books: [] }
      map.set(key, group)
    }
    group.books.push(book)
  }
  const groups = [...map.values()]
  if (sort === 'title' || sort === 'author') {
    groups.sort((a, b) => {
      if (a.key === NO_AUTHOR_KEY || b.key === NO_AUTHOR_KEY)
        return a.key === NO_AUTHOR_KEY ? 1 : -1
      return (
        collator.compare(lastName(a.books[0]!), lastName(b.books[0]!)) ||
        collator.compare(a.label, b.label)
      )
    })
  } else {
    groups.sort((a, b) => (a.key === NO_AUTHOR_KEY ? 1 : 0) - (b.key === NO_AUTHOR_KEY ? 1 : 0))
  }
  return groups
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function distinctMonths(clippings: readonly Clipping[]): number {
  return new Set(clippings.filter((c) => c.addedAt).map((c) => monthKey(c.addedAt!))).size
}

/**
 * Sinnvoller Standard: Kleine Bücher bleiben ungruppiert, Bücher, die über mehrere Monate
 * gelesen wurden, werden nach Monat gegliedert, alle anderen nach Position.
 */
export function defaultGrouping(clippings: readonly Clipping[]): ResolvedGrouping {
  if (clippings.length < 6) return 'none'
  return distinctMonths(clippings) >= 3 ? 'month' : 'position'
}

export function resolveGrouping(
  choice: ClippingGrouping,
  clippings: readonly Clipping[],
): ResolvedGrouping {
  return choice === 'auto' ? defaultGrouping(clippings) : choice
}

const byTime = (a: Clipping, b: Clipping) =>
  (a.addedAt?.getTime() ?? 0) - (b.addedAt?.getTime() ?? 0) || a.index - b.index

const byPosition = (a: Clipping, b: Clipping) =>
  (a.location?.start ?? Infinity) - (b.location?.start ?? Infinity) || a.index - b.index

/** Gruppiert nach Monat des Markierens, neueste Monate zuerst, innerhalb eines Monats chronologisch. */
export function groupByMonth(clippings: readonly Clipping[]): ClippingGroup[] {
  const map = new Map<string, ClippingGroup>()
  for (const c of [...clippings].sort(byTime)) {
    const key = c.addedAt ? monthKey(c.addedAt) : ''
    let group = map.get(key)
    if (!group) {
      group = {
        key: key || 'none',
        label: c.addedAt ? formatMonth(c.addedAt) : t('group.noDate'),
        clippings: [],
      }
      map.set(key, group)
    }
    group.clippings.push(c)
  }
  return [...map.values()].sort((a, b) => {
    if (a.key === 'none' || b.key === 'none') return a.key === 'none' ? 1 : -1
    return b.key.localeCompare(a.key)
  })
}

/** Schrittweite der Positionsbereiche, passend zur Länge des Buchs. */
export function positionStep(clippings: readonly Clipping[]): number {
  const max = Math.max(0, ...clippings.map((c) => c.location?.start ?? 0))
  if (max <= 1000) return 100
  if (max <= 5000) return 500
  return 1000
}

/** Gruppiert nach Positionsbereichen ("Position 500–999") in Lesereihenfolge. */
export function groupByPosition(clippings: readonly Clipping[]): ClippingGroup[] {
  const step = positionStep(clippings)
  const map = new Map<number, ClippingGroup>()
  let missing: ClippingGroup | undefined
  for (const c of [...clippings].sort(byPosition)) {
    if (!c.location) {
      missing ??= { key: 'none', label: t('group.noPosition'), clippings: [] }
      missing.clippings.push(c)
      continue
    }
    const from = Math.floor(c.location.start / step) * step
    let group = map.get(from)
    if (!group) {
      group = {
        key: String(from),
        label: t('group.position', {
          from: from.toLocaleString(intlLocale.value),
          to: (from + step - 1).toLocaleString(intlLocale.value),
        }),
        clippings: [],
      }
      map.set(from, group)
    }
    group.clippings.push(c)
  }
  const groups = [...map.entries()].sort((a, b) => a[0] - b[0]).map(([, g]) => g)
  return missing ? [...groups, missing] : groups
}

export function groupClippings(
  clippings: readonly Clipping[],
  grouping: ResolvedGrouping,
): ClippingGroup[] {
  if (grouping === 'month') return groupByMonth(clippings)
  if (grouping === 'position') return groupByPosition(clippings)
  return [{ key: 'all', label: '', clippings: [...clippings] }]
}
