import type { Book, Clipping, ClippingType, LocationRange } from './types'
import { parseKindleDate } from './parseDate'
import { cleanAuthor, cleanTitle } from './display'

const SEPARATOR = /^={10}\s*$/m

interface RawClipping extends Clipping {
  title: string
  author?: string
}

export interface ParseResult {
  books: Book[]
  /** Anzahl der Einträge in der Datei (vor dem Zusammenfassen). */
  entryCount: number
  /** Einträge, die nicht gelesen werden konnten. */
  skipped: number
}

/** Liest Titel und Autor aus der ersten Zeile, z. B. "Moby Dick (Melville, Herman)". */
export function parseTitleLine(line: string): { title: string; author?: string } {
  const clean = line.replace(/﻿/g, '').trim()
  // Der Autor steht in der letzten Klammer am Zeilenende.
  const m = /^(.*\S)\s*\(([^()]*)\)$/.exec(clean)
  if (m && m[2]!.trim()) return { title: m[1]!.trim(), author: m[2]!.trim() }
  return { title: clean }
}

export function parseType(meta: string): ClippingType {
  const s = meta.toLowerCase()
  if (/markierung|highlight/.test(s)) return 'highlight'
  if (/notiz|\bnote\b/.test(s)) return 'note'
  if (/lesezeichen|bookmark/.test(s)) return 'bookmark'
  return 'unknown'
}

function expandEnd(start: number, endRaw: string): number {
  // Ältere Kindles kürzen das Ende ab: "Loc. 1234-36" bedeutet 1234-1236.
  const end = Number(endRaw)
  const startStr = String(start)
  if (end < start && endRaw.length < startStr.length) {
    return Number(startStr.slice(0, startStr.length - endRaw.length) + endRaw)
  }
  return end
}

export function parseLocation(meta: string): LocationRange | undefined {
  const re = /(?:position|location|loc\.?)\s*#?\s*(\d+)(?:\s*-\s*(\d+))?/gi
  let found: LocationRange | undefined
  // Bei mehreren Angaben gewinnt die letzte (manche Geräte nennen die Position doppelt).
  for (const m of meta.matchAll(re)) {
    const start = Number(m[1])
    found = { start, end: m[2] ? expandEnd(start, m[2]) : start }
  }
  return found
}

export function parsePage(meta: string): string | undefined {
  const m = /(?:seite|page)\s+([0-9ivxlcdm]+(?:-[0-9ivxlcdm]+)?)/i.exec(meta)
  return m?.[1]
}

export function parseMeta(meta: string) {
  const dateMatch = /(?:hinzugefügt am|added on)\s+(.*)$/i.exec(meta)
  return {
    type: parseType(meta),
    page: parsePage(meta),
    location: parseLocation(meta),
    addedAt: dateMatch ? parseKindleDate(dateMatch[1]!) : undefined,
  }
}

export function bookId(title: string, author?: string): string {
  const base = `${title} ${author ?? ''}`
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return base || 'unbenannt'
}

function parseEntry(block: string, index: number): RawClipping | undefined {
  const lines = block.split('\n')
  while (lines.length && !lines[0]!.replace(/﻿/g, '').trim()) lines.shift()
  if (lines.length < 2) return undefined
  const titleLine = lines[0]!
  const metaLine = lines[1]!.trim()
  if (!/^[-–]/.test(metaLine)) return undefined

  const { title, author } = parseTitleLine(titleLine)
  if (!title) return undefined
  const content = lines.slice(2).join('\n').trim()

  return {
    index,
    title,
    author,
    bookId: bookId(title, author),
    content,
    notes: [],
    ...parseMeta(metaLine.replace(/^[-–]\s*/, '')),
  }
}

function overlaps(a?: LocationRange, b?: LocationRange): boolean {
  return !!a && !!b && a.start <= b.end && b.start <= a.end
}

function isNewer(a: Clipping, b: Clipping): boolean {
  if (a.addedAt && b.addedAt) return a.addedAt.getTime() >= b.addedAt.getTime()
  return a.index > b.index
}

/**
 * Fasst doppelte Markierungen zusammen: Wird eine Stelle nachträglich erweitert oder
 * gekürzt, legt der Kindle einen neuen Eintrag an, ohne den alten zu löschen.
 * Gilt als Duplikat, wenn sich die Positionen überlappen und ein Text den anderen
 * enthält oder beide an derselben Position beginnen. Behalten wird die neuere Fassung.
 */
function isDuplicate(a: Clipping, b: Clipping): boolean {
  if (a.type !== b.type || !a.location || !b.location) return false
  if (a.type === 'highlight') {
    return (
      overlaps(a.location, b.location) &&
      (a.location.start === b.location.start ||
        a.content.includes(b.content) ||
        b.content.includes(a.content))
    )
  }
  return a.location.start === b.location.start && a.content === b.content
}

function dedupeHighlights(clippings: Clipping[]): Clipping[] {
  const result: Clipping[] = []
  for (const c of clippings) {
    const dupIdx = result.findIndex((r) => isDuplicate(r, c))
    if (dupIdx === -1) {
      result.push(c)
    } else if (isNewer(c, result[dupIdx]!)) {
      result[dupIdx] = c
    }
  }
  return result
}

/** Hängt Notizen an die Markierung, deren Positionsbereich die Notiz enthält. */
function attachNotes(clippings: Clipping[]): Clipping[] {
  const highlights = clippings.filter((c) => c.type === 'highlight')
  return clippings.filter((c) => {
    if (c.type !== 'note' || !c.location) return true
    const loc = c.location.start
    const target =
      highlights.find((h) => h.location && h.location.end === loc) ??
      highlights.find((h) => h.location && h.location.start <= loc && loc <= h.location.end)
    if (!target) return true
    target.notes.push(c)
    return false
  })
}

function compareClippings(a: Clipping, b: Clipping): number {
  const la = a.location?.start
  const lb = b.location?.start
  if (la !== undefined && lb !== undefined && la !== lb) return la - lb
  if (la !== undefined && lb === undefined) return -1
  if (la === undefined && lb !== undefined) return 1
  return a.index - b.index
}

/** Normalisiert Zeilenumbrüche und entfernt BOMs. */
export function normalizeText(text: string): string {
  return text.replace(/\r\n?/g, '\n').replace(/﻿/g, '')
}

interface BookGroupDraft {
  title: string
  author?: string
  items: Clipping[]
}

/** Ordnet die Einträge nach Buch-ID, in der Reihenfolge ihres ersten Auftretens. */
function groupByBook(entries: RawClipping[]): Map<string, BookGroupDraft> {
  const grouped = new Map<string, BookGroupDraft>()
  for (const entry of entries) {
    const { title, author, ...clipping } = entry
    let group = grouped.get(entry.bookId)
    if (!group) {
      group = { title, author, items: [] }
      grouped.set(entry.bookId, group)
    }
    group.items.push(clipping)
  }
  return grouped
}

/** Neuester Zeitstempel. Kein Math.max(...dates): Der Spread sprengt bei sehr vielen Einträgen den Stack. */
function latestAddedAt(items: Clipping[]): Date | undefined {
  let latest: number | undefined
  for (const c of items) {
    const t = c.addedAt?.getTime()
    if (t !== undefined && (latest === undefined || t > latest)) latest = t
  }
  return latest !== undefined ? new Date(latest) : undefined
}

function buildBook(id: string, group: BookGroupDraft): Book {
  const clippings = attachNotes(dedupeHighlights(group.items)).sort(compareClippings)
  for (const c of clippings) c.notes.sort(compareClippings)
  return {
    id,
    title: group.title,
    displayTitle: cleanTitle(group.title),
    author: group.author,
    displayAuthor: cleanAuthor(group.author),
    clippings,
    lastAddedAt: latestAddedAt(group.items),
  }
}

export function parseClippings(text: string): ParseResult {
  const blocks = normalizeText(text)
    .split(SEPARATOR)
    .filter((b) => b.trim())

  const raw: RawClipping[] = []
  let skipped = 0
  blocks.forEach((block, i) => {
    const entry = parseEntry(block, i)
    if (entry) raw.push(entry)
    else skipped++
  })

  const books = [...groupByBook(raw)].map(([id, group]) => buildBook(id, group))
  books.sort((a, b) => a.title.localeCompare(b.title, 'de', { sensitivity: 'base' }))

  return { books, entryCount: blocks.length, skipped }
}
