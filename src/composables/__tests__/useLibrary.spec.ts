import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it } from 'vitest'
import { ImportError } from '@/lib/importFile'
import {
  closeLibraryDb,
  LEGACY_NAME_KEY,
  LEGACY_TEXT_KEY,
  loadLibrary,
  saveLibrary,
} from '@/lib/libraryStore'
import { resetLibraryState, useLibrary } from '../useLibrary'

const entry = (title: string, pos: string, text: string) =>
  `${title}\n- Ihre Markierung bei Position ${pos} | Hinzugefügt am Montag, 1. Januar 2024 10:00:00\n\n${text}\n==========\n`

const VALID = entry('Faust (Goethe)', '1-2', 'Hallo')
const NEWER = VALID + entry('Moby Dick (Melville, Herman)', '5-6', 'Call me Ishmael.')

/** Neuer Seitenaufruf: Zustand verwerfen, Datenbank neu öffnen, gespeicherten Stand laden. */
async function reload() {
  resetLibraryState()
  await closeLibraryDb()
  const lib = useLibrary()
  await lib.ready
  return lib
}

beforeEach(async () => {
  resetLibraryState()
  await closeLibraryDb()
  globalThis.indexedDB = new IDBFactory()
  localStorage.clear()
})

describe('useLibrary.importFile', () => {
  it('übernimmt eine gültige Datei und beendet den Ladezustand', async () => {
    const lib = useLibrary()
    const pending = lib.importFile(new File([VALID], 'a.txt'))
    expect(lib.importing.value).not.toBeNull()
    await pending
    expect(lib.importing.value).toBeNull()
    expect(lib.books.value).toHaveLength(1)
    expect(lib.fileName.value).toBe('a.txt')
    expect(lib.persisted.value).toBe(true)
  })

  it('lässt die geladene Bibliothek bei einer ungültigen Datei unberührt', async () => {
    const lib = useLibrary()
    await lib.importFile(new File([VALID], 'a.txt'))
    await expect(lib.importFile(new File(['kein Kindle'], 'b.txt'))).rejects.toBeInstanceOf(
      ImportError,
    )
    expect(lib.importing.value).toBeNull()
    expect(lib.books.value).toHaveLength(1)
    expect(lib.fileName.value).toBe('a.txt')
  })
})

describe('useLibrary: Speicherung in IndexedDB', () => {
  it('lädt die gespeicherte Bibliothek beim nächsten Besuch', async () => {
    await useLibrary().importFile(new File([VALID], 'a.txt'))
    const lib = await reload()
    expect(lib.restoring.value).toBe(false)
    expect(lib.books.value).toHaveLength(1)
    expect(lib.fileName.value).toBe('a.txt')
    expect(lib.persisted.value).toBe(true)
  })

  it('zeigt den Ladezustand, solange der gespeicherte Stand gelesen wird', async () => {
    await saveLibrary(VALID, 'a.txt')
    resetLibraryState()
    await closeLibraryDb()
    const lib = useLibrary()
    expect(lib.restoring.value).toBe(true)
    await lib.ready
    expect(lib.restoring.value).toBe(false)
    expect(lib.books.value).toHaveLength(1)
  })

  it('übernimmt eine Bibliothek aus der früheren localStorage-Speicherung', async () => {
    localStorage.setItem(LEGACY_TEXT_KEY, VALID)
    localStorage.setItem(LEGACY_NAME_KEY, 'alt.txt')
    const lib = await reload()
    expect(lib.books.value).toHaveLength(1)
    expect(lib.fileName.value).toBe('alt.txt')
    expect(localStorage.getItem(LEGACY_TEXT_KEY)).toBeNull()
    expect(await loadLibrary()).toMatchObject({ text: VALID, name: 'alt.txt' })
  })

  it('löscht die Bibliothek auch aus dem Speicher', async () => {
    const lib = useLibrary()
    await lib.importFile(new File([VALID], 'a.txt'))
    await lib.clear()
    expect(lib.books.value).toHaveLength(0)
    expect((await reload()).books.value).toHaveLength(0)
  })

  it('speichert Beispieldaten nicht', async () => {
    const lib = useLibrary()
    await lib.ready
    lib.loadSample()
    expect(lib.books.value.length).toBeGreaterThan(0)
    expect((await reload()).books.value).toHaveLength(0)
  })
})

describe('useLibrary: Zusammenführen', () => {
  it('fügt neue Einträge zur Bibliothek hinzu und speichert das Ergebnis', async () => {
    const lib = useLibrary()
    await lib.importFile(new File([VALID], 'alt.txt'))
    await lib.importFile(new File([NEWER], 'neu.txt'), 'merge')
    expect(lib.books.value.map((b) => b.displayTitle)).toEqual(['Faust', 'Moby Dick'])
    expect(lib.lastImport.value).toEqual({ mode: 'merge', added: 1 })
    expect(lib.result.value?.entryCount).toBe(2)

    const again = await reload()
    expect(again.books.value).toHaveLength(2)
    expect(again.fileName.value).toBe('neu.txt')
  })

  it('behält Bücher, die in der neuen Datei fehlen', async () => {
    const lib = useLibrary()
    await lib.importFile(new File([NEWER], 'alt.txt'))
    const other = entry('Die Verwandlung (Kafka, Franz)', '3-4', 'Als Gregor Samsa')
    await lib.importFile(new File([other], 'neu.txt'), 'merge')
    expect(lib.books.value).toHaveLength(3)
  })

  it('meldet, wenn nichts Neues dabei ist, und lässt alles unverändert', async () => {
    const lib = useLibrary()
    await lib.importFile(new File([NEWER], 'alt.txt'))
    const before = lib.result.value
    await lib.importFile(new File([VALID], 'neu.txt'), 'merge')
    expect(lib.lastImport.value).toEqual({ mode: 'merge', added: 0 })
    expect(lib.result.value).toBe(before)
    expect(lib.fileName.value).toBe('alt.txt')
  })

  it('führt mit dem gespeicherten Stand zusammen, auch direkt nach dem Neuladen', async () => {
    await saveLibrary(VALID, 'alt.txt')
    resetLibraryState()
    await closeLibraryDb()
    const lib = useLibrary()
    // Kein Warten auf lib.ready: importFile wartet selbst auf den gespeicherten Stand.
    await lib.importFile(new File([NEWER], 'neu.txt'), 'merge')
    expect(lib.lastImport.value).toEqual({ mode: 'merge', added: 1 })
    expect(lib.books.value).toHaveLength(2)
  })

  it('ersetzt beim Zusammenführen mit Beispieldaten statt sie zu übernehmen', async () => {
    const lib = useLibrary()
    await lib.ready
    lib.loadSample()
    await lib.importFile(new File([VALID], 'a.txt'), 'merge')
    expect(lib.books.value).toHaveLength(1)
    expect(lib.isSample.value).toBe(false)
    expect(lib.lastImport.value?.mode).toBe('replace')
  })

  it('ersetzt ohne Zusammenführen die ganze Bibliothek', async () => {
    const lib = useLibrary()
    await lib.importFile(new File([NEWER], 'alt.txt'))
    await lib.importFile(new File([VALID], 'neu.txt'))
    expect(lib.books.value).toHaveLength(1)
    expect((await reload()).books.value).toHaveLength(1)
  })
})
