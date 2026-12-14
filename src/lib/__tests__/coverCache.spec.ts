import { describe, expect, it } from 'vitest'
import {
  COVER_CACHE_KEY,
  HIT_TTL_MS,
  MAX_ENTRIES,
  MISS_TTL_MS,
  cacheKey,
  readCache,
  writeCache,
  type CacheData,
} from '../coverCache'

function fakeStorage(initial?: string) {
  const data = new Map<string, string>()
  if (initial !== undefined) data.set(COVER_CACHE_KEY, initial)
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  }
}

const NOW = 1_700_000_000_000

describe('cacheKey', () => {
  it('ignoriert Groß-/Kleinschreibung und überflüssige Leerzeichen', () => {
    expect(cacheKey('  Faust ', 'Johann  Goethe')).toBe(cacheKey('faust', 'johann goethe'))
    expect(cacheKey('Faust')).toBe('faust|')
  })
})

describe('readCache', () => {
  it('liest gültige Einträge', () => {
    const data: CacheData = {
      a: { at: NOW - 1000, info: { coverId: 1, subjects: [] } },
      b: { at: NOW, info: null },
    }
    expect(readCache(fakeStorage(JSON.stringify(data)), NOW)).toEqual(data)
  })

  it('verwirft abgelaufene Einträge, "nicht gefunden" früher als Treffer', () => {
    const data: CacheData = {
      hitOld: { at: NOW - HIT_TTL_MS - 1, info: { subjects: [] } },
      hitOk: { at: NOW - HIT_TTL_MS + 1000, info: { subjects: [] } },
      missOld: { at: NOW - MISS_TTL_MS - 1, info: null },
      missOk: { at: NOW - MISS_TTL_MS + 1000, info: null },
    }
    expect(Object.keys(readCache(fakeStorage(JSON.stringify(data)), NOW)).sort()).toEqual([
      'hitOk',
      'missOk',
    ])
  })

  it('verwirft Einträge aus der Zukunft und kaputte Einträge', () => {
    const raw = JSON.stringify({
      future: { at: NOW + 10 * 60_000, info: null },
      noAt: { info: null },
      noSubjects: { at: NOW, info: { coverId: 1 } },
      junk: 5,
    })
    expect(readCache(fakeStorage(raw), NOW)).toEqual({})
  })

  it('übersteht kaputtes JSON, falsche Typen und fehlenden Speicher', () => {
    expect(readCache(fakeStorage('{kaputt'), NOW)).toEqual({})
    expect(readCache(fakeStorage('[]'), NOW)).toEqual({})
    expect(readCache(fakeStorage('null'), NOW)).toEqual({})
    expect(readCache(fakeStorage(), NOW)).toEqual({})
    expect(
      readCache(
        {
          getItem: () => {
            throw new Error('gesperrt')
          },
        },
        NOW,
      ),
    ).toEqual({})
  })
})

describe('writeCache', () => {
  it('schreibt und liest wieder dasselbe', () => {
    const storage = fakeStorage()
    const data: CacheData = {
      a: { at: Date.now(), info: { coverId: 3, year: 1999, subjects: ['x'] } },
    }
    expect(writeCache(storage, data)).toBe(true)
    expect(readCache(storage)).toEqual(data)
  })

  it('behält höchstens die neuesten Einträge', () => {
    const storage = fakeStorage()
    const data: CacheData = {}
    for (let i = 0; i < MAX_ENTRIES + 20; i++) data[`k${i}`] = { at: NOW + i, info: null }
    writeCache(storage, data)
    const stored = JSON.parse(storage.getItem(COVER_CACHE_KEY)!) as CacheData
    expect(Object.keys(stored)).toHaveLength(MAX_ENTRIES)
    expect(stored['k0']).toBeUndefined()
    expect(stored[`k${MAX_ENTRIES + 19}`]).toBeDefined()
  })

  it('meldet false, wenn der Speicher voll oder gesperrt ist', () => {
    expect(
      writeCache(
        {
          setItem: () => {
            throw new Error('QuotaExceededError')
          },
        },
        {},
      ),
    ).toBe(false)
  })
})
