/** Zugriff auf die Open-Library-Suche (https://openlibrary.org/dev/docs/api/search). */

export const OPEN_LIBRARY_ORIGIN = 'https://openlibrary.org'
export const COVERS_ORIGIN = 'https://covers.openlibrary.org'

export interface BookInfo {
  /** ID des Covers bei Open Library. */
  coverId?: number
  /** Jahr der Erstveröffentlichung. */
  year?: number
  /** Seitenzahl (Median über alle Ausgaben). */
  pages?: number
  /** Einige Schlagwörter. */
  subjects: string[]
}

export type FetchLike = (url: string, init?: { signal?: AbortSignal }) => Promise<Response>

const FIELDS = 'title,author_name,cover_i,first_publish_year,number_of_pages_median,subject'
const MAX_SUBJECTS = 4

export function searchUrl(title: string, author?: string): string {
  const params = new URLSearchParams({ title, limit: '5', fields: FIELDS })
  if (author) params.set('author', author)
  return `${OPEN_LIBRARY_ORIGIN}/search.json?${params}`
}

/** `default=false` lässt Open Library bei fehlendem Cover mit 404 statt mit einem Leerbild antworten. */
export function coverUrl(coverId: number): string {
  return `${COVERS_ORIGIN}/b/id/${coverId}-M.jpg?default=false`
}

const isPositiveInt = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0

/** Wählt aus der Antwort den besten Treffer (bevorzugt einen mit Cover). Gibt null zurück, wenn nichts passt. */
export function parseSearchResponse(json: unknown): BookInfo | null {
  const docs = (json as { docs?: unknown } | null)?.docs
  if (!Array.isArray(docs)) return null
  const objects = docs.filter((d): d is Record<string, unknown> => !!d && typeof d === 'object')
  const doc = objects.find((d) => isPositiveInt(d.cover_i)) ?? objects[0]
  if (!doc) return null

  const subjects = Array.isArray(doc.subject)
    ? doc.subject.filter((s): s is string => typeof s === 'string' && s.length <= 40)
    : []
  const info: BookInfo = { subjects: [...new Set(subjects)].slice(0, MAX_SUBJECTS) }
  if (isPositiveInt(doc.cover_i)) info.coverId = doc.cover_i
  if (isPositiveInt(doc.first_publish_year)) info.year = doc.first_publish_year
  if (isPositiveInt(doc.number_of_pages_median)) info.pages = doc.number_of_pages_median
  return info
}

/** Titel ohne Untertitel ("Moby Dick: or, the White Whale" wird zu "Moby Dick"). */
export function mainTitle(title: string): string {
  return title.split(/[:(–—]/)[0]!.trim()
}

async function search(
  title: string,
  author: string | undefined,
  fetchImpl: FetchLike,
  signal?: AbortSignal,
): Promise<BookInfo | null> {
  const response = await fetchImpl(searchUrl(title, author), { signal })
  if (!response.ok) throw new Error(`Open Library: HTTP ${response.status}`)
  return parseSearchResponse(await response.json())
}

/**
 * Sucht ein Buch nach Titel und Autor. Gibt null zurück, wenn es nichts gibt (das darf
 * zwischengespeichert werden), und wirft bei Netzwerk- oder Serverfehlern (nicht speichern).
 */
export async function fetchBookInfo(
  title: string,
  author?: string,
  fetchImpl: FetchLike = (url, init) =>
    fetch(url, { ...init, credentials: 'omit', referrerPolicy: 'no-referrer' }),
  signal?: AbortSignal,
): Promise<BookInfo | null> {
  const first = await search(title, author, fetchImpl, signal)
  if (first) return first
  const short = mainTitle(title)
  return short && short !== title ? search(short, author, fetchImpl, signal) : null
}
