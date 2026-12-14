import type { Book, Clipping } from './types'

export interface RandomQuote {
  book: Book
  clipping: Clipping
}

/** Wählt eine zufällige Markierung in lesbarer Länge. */
export function pickRandomQuote(
  books: readonly Book[],
  random: () => number = Math.random,
): RandomQuote | undefined {
  const all: RandomQuote[] = []
  for (const book of books) {
    for (const clipping of book.clippings) {
      const len = clipping.content.length
      if (clipping.type === 'highlight' && len >= 20 && len <= 400) all.push({ book, clipping })
    }
  }
  if (!all.length) return undefined
  return all[Math.min(all.length - 1, Math.floor(random() * all.length))]
}
