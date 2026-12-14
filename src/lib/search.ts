import type { Book, Clipping } from './types'

export interface SearchHit {
  book: Book
  clipping: Clipping
}

export interface TextPart {
  text: string
  match: boolean
}

/** Zerlegt die Eingabe in Suchbegriffe (alle müssen vorkommen). */
export function queryTerms(query: string): string[] {
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 0)
}

export function bookMatches(book: Book, terms: string[]): boolean {
  if (!terms.length) return true
  const haystack = `${book.displayTitle} ${book.title} ${book.author ?? ''}`.toLowerCase()
  return terms.every((t) => haystack.includes(t))
}

function clippingText(c: Clipping): string {
  return [c.content, ...c.notes.map((n) => n.content)].join('\n').toLowerCase()
}

/** Volltextsuche über Markierungen, Notizen und Lesezeichen aller Bücher. */
export function searchClippings(books: readonly Book[], terms: string[]): SearchHit[] {
  if (!terms.length) return []
  const hits: SearchHit[] = []
  for (const book of books) {
    for (const clipping of book.clippings) {
      const text = clippingText(clipping)
      if (terms.every((t) => text.includes(t))) hits.push({ book, clipping })
    }
  }
  return hits
}

/** Teilt einen Text in Abschnitte, damit Treffer hervorgehoben werden können. */
export function highlightParts(text: string, terms: string[]): TextPart[] {
  if (!terms.length || !text) return [{ text, match: false }]
  const pattern = terms
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((a, b) => b.length - a.length)
    .join('|')
  // Durch die Capture-Gruppe liegen die Treffer in split() an den ungeraden Indizes.
  return text
    .split(new RegExp(`(${pattern})`, 'gi'))
    .map((part, i) => ({ text: part, match: i % 2 === 1 }))
    .filter((part) => part.text !== '')
}
