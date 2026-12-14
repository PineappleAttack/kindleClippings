export type ClippingType = 'highlight' | 'note' | 'bookmark' | 'unknown'

export interface LocationRange {
  start: number
  end: number
}

export interface Clipping {
  /** Laufende Nummer in der Originaldatei, stabil für Sortierung und Keys. */
  index: number
  bookId: string
  type: ClippingType
  /** Seitenangabe wie im Kindle (kann römisch sein, z. B. "xiv"). */
  page?: string
  location?: LocationRange
  addedAt?: Date
  content: string
  /** Notizen, die zu dieser Markierung gehören. */
  notes: Clipping[]
}

export interface Book {
  id: string
  title: string
  author?: string
  clippings: Clipping[]
  lastAddedAt?: Date
}
