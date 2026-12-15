import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { safeGet, safeRemove, safeSet } from '../safeStorage'

describe('safeStorage', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  it('liest, schreibt und löscht Werte', () => {
    expect(safeGet('k')).toBeNull()
    expect(safeSet('k', 'v')).toBe(true)
    expect(safeGet('k')).toBe('v')
    safeSet('a', '1')
    safeRemove('k', 'a')
    expect(safeGet('k')).toBeNull()
    expect(safeGet('a')).toBeNull()
  })

  it('wirft nicht, wenn der Speicher nicht verfügbar ist', () => {
    const fail = () => {
      throw new DOMException('denied', 'SecurityError')
    }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(fail)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(fail)
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(fail)
    expect(safeGet('k')).toBeNull()
    expect(safeSet('k', 'v')).toBe(false)
    expect(() => safeRemove('k', 'a')).not.toThrow()
  })

  it('versucht beim Löschen alle Schlüssel, auch wenn einer fehlschlägt', () => {
    const spy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('boom')
    })
    safeRemove('a', 'b', 'c')
    expect(spy).toHaveBeenCalledTimes(3)
  })
})
