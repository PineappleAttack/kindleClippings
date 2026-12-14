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
  /** Titel wie in der Datei. */
  title: string
  /** Aufgeräumter Titel für die Anzeige (ohne ".mobi", "(German Edition)" usw.). */
  displayTitle: string
  author?: string
  /** Autor als "Vorname Nachname" für die Anzeige. */
  displayAuthor?: string
  clippings: Clipping[]
  lastAddedAt?: Date
}
