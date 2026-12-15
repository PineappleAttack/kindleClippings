import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  closeLibraryDb,
  deleteLibrary,
  LEGACY_NAME_KEY,
  LEGACY_TEXT_KEY,
  loadLibrary,
  saveLibrary,
} from '../libraryStore'

describe('libraryStore', () => {
  beforeEach(async () => {
    await closeLibraryDb()
    globalThis.indexedDB = new IDBFactory()
    localStorage.clear()
  })
  afterEach(() => vi.restoreAllMocks())

  it('speichert und liest die Bibliothek', async () => {
    expect(await loadLibrary()).toBeNull()
    expect(await saveLibrary('Text', 'a.txt')).toBe(true)
    // Auch nach neuem Öffnen der Datenbank (wie nach einem Neuladen der Seite).
    await closeLibraryDb()
    expect(await loadLibrary()).toMatchObject({ text: 'Text', name: 'a.txt' })
  })

  it('speichert auch Texte, die über das localStorage-Limit gehen', async () => {
    const big = 'x'.repeat(12 * 1024 * 1024)
    expect(await saveLibrary(big, 'gross.txt')).toBe(true)
    expect((await loadLibrary())?.text.length).toBe(big.length)
  })

  it('löscht die Bibliothek', async () => {
    await saveLibrary('Text', 'a.txt')
    await deleteLibrary()
    expect(await loadLibrary()).toBeNull()
  })

  it('übernimmt eine alte Speicherung aus localStorage und räumt sie danach weg', async () => {
    localStorage.setItem(LEGACY_TEXT_KEY, 'Alt')
    localStorage.setItem(LEGACY_NAME_KEY, 'alt.txt')
    expect(await loadLibrary()).toMatchObject({ text: 'Alt', name: 'alt.txt' })
    expect(localStorage.getItem(LEGACY_TEXT_KEY)).toBeNull()
    expect(localStorage.getItem(LEGACY_NAME_KEY)).toBeNull()
    await closeLibraryDb()
    expect(await loadLibrary()).toMatchObject({ text: 'Alt', name: 'alt.txt' })
  })

  it('behält die alte Speicherung, wenn IndexedDB nicht verfügbar ist', async () => {
    // @ts-expect-error: Browser ohne IndexedDB nachstellen.
    delete globalThis.indexedDB
    localStorage.setItem(LEGACY_TEXT_KEY, 'Alt')
    expect(await loadLibrary()).toMatchObject({ text: 'Alt' })
    expect(localStorage.getItem(LEGACY_TEXT_KEY)).toBe('Alt')
    expect(await saveLibrary('Neu', 'n.txt')).toBe(false)
  })

  it('löscht beim Löschen auch eine noch nicht übernommene alte Speicherung', async () => {
    localStorage.setItem(LEGACY_TEXT_KEY, 'Alt')
    await deleteLibrary()
    expect(localStorage.getItem(LEGACY_TEXT_KEY)).toBeNull()
    expect(await loadLibrary()).toBeNull()
  })

  it('meldet einen Fehler beim Schreiben als false', async () => {
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('voll', 'QuotaExceededError')
    })
    expect(await saveLibrary('Text', 'a.txt')).toBe(false)
  })
})
