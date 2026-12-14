import type { BookInfo } from './openLibrary'

export const COVER_CACHE_KEY = 'kindle-clippings:covers'
/** Treffer bleiben lange gültig, "nicht gefunden" nur kurz, falls Open Library das Buch später kennt. */
export const HIT_TTL_MS = 90 * 24 * 3600 * 1000
export const MISS_TTL_MS = 14 * 24 * 3600 * 1000
export const MAX_ENTRIES = 300

export interface CacheEntry {
  at: number
  /** null = Open Library kennt das Buch nicht. */
  info: BookInfo | null
}

export type CacheData = Record<string, CacheEntry>

export function cacheKey(title: string, author?: string): string {
  const norm = (s: string) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
  return `${norm(title)}|${norm(author ?? '')}`
}

export function isFresh(entry: CacheEntry, now = Date.now()): boolean {
  return now - entry.at < (entry.info ? HIT_TTL_MS : MISS_TTL_MS) && entry.at <= now + 60_000
}

function isEntry(value: unknown): value is CacheEntry {
  if (!value || typeof value !== 'object') return false
  const e = value as Partial<CacheEntry>
  if (typeof e.at !== 'number') return false
  if (e.info === null) return true
  return !!e.info && typeof e.info === 'object' && Array.isArray(e.info.subjects)
}

/** Liest den Zwischenspeicher. Kaputte oder abgelaufene Einträge werden ignoriert. */
export function readCache(storage: Pick<Storage, 'getItem'>, now = Date.now()): CacheData {
  try {
    const raw = JSON.parse(storage.getItem(COVER_CACHE_KEY) ?? '{}') as unknown
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
    const out: CacheData = {}
    for (const [key, entry] of Object.entries(raw)) {
      if (isEntry(entry) && isFresh(entry, now)) out[key] = entry
    }
    return out
  } catch {
    return {}
  }
}

/** Speichert höchstens MAX_ENTRIES Einträge (die neuesten). Gibt false zurück, wenn das Speichern scheitert. */
export function writeCache(storage: Pick<Storage, 'setItem'>, data: CacheData): boolean {
  const newest = Object.entries(data)
    .sort((a, b) => b[1].at - a[1].at)
    .slice(0, MAX_ENTRIES)
  try {
    storage.setItem(COVER_CACHE_KEY, JSON.stringify(Object.fromEntries(newest)))
    return true
  } catch {
    return false
  }
}
