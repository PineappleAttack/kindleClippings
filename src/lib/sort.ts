import type { Book } from './types'

export type SortKey = 'title' | 'author' | 'count' | 'recent'

export const SORT_KEYS: readonly SortKey[] = ['title', 'author', 'count', 'recent']

/** Deutsche Sortierung, ohne Groß-/Kleinschreibung und mit Zahlen in natürlicher Reihenfolge. */
export const collator = new Intl.Collator('de', { sensitivity: 'base', numeric: true })

export function sortBooks(books: readonly Book[], key: SortKey): Book[] {
  const byTitle = (a: Book, b: Book) => collator.compare(a.displayTitle, b.displayTitle)
  const copy = [...books]
  switch (key) {
    case 'author':
      return copy.sort((a, b) => {
        // Ohne Autor ans Ende.
        if (!a.displayAuthor !== !b.displayAuthor) return a.displayAuthor ? -1 : 1
        return collator.compare(lastName(a), lastName(b)) || byTitle(a, b)
      })
    case 'count':
      return copy.sort((a, b) => b.clippings.length - a.clippings.length || byTitle(a, b))
    case 'recent':
      return copy.sort(
        (a, b) =>
          (b.lastAddedAt?.getTime() ?? 0) - (a.lastAddedAt?.getTime() ?? 0) || byTitle(a, b),
      )
    default:
      return copy.sort(byTitle)
  }
}

export function lastName(book: Book): string {
  // Der Originalautor steht als "Nachname, Vorname" in der Datei; sonst letztes Wort.
  const raw = book.author ?? ''
  return raw.includes(',') ? raw.split(',')[0]!.trim() : (raw.split(/\s+/).pop() ?? '')
}
