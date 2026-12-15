import { beforeEach, describe, expect, it } from 'vitest'
import { ImportError } from '@/lib/importFile'
import { resetLibraryState, useLibrary } from '../useLibrary'

const VALID =
  'Faust (Goethe)\n- Ihre Markierung bei Position 1-2 | Hinzugefügt am Montag, 1. Januar 2024 10:00:00\n\nHallo\n==========\n'

describe('useLibrary.importFile', () => {
  beforeEach(() => {
    localStorage.clear()
    resetLibraryState()
  })

  it('übernimmt eine gültige Datei und beendet den Ladezustand', async () => {
    const lib = useLibrary()
    const pending = lib.importFile(new File([VALID], 'a.txt'))
    expect(lib.importing.value).not.toBeNull()
    await pending
    expect(lib.importing.value).toBeNull()
    expect(lib.books.value).toHaveLength(1)
    expect(lib.fileName.value).toBe('a.txt')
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
