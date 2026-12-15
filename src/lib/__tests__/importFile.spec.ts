import { describe, expect, it, vi } from 'vitest'
import {
  ImportError,
  MAX_FILE_BYTES,
  importClippingsFile,
  looksBinary,
  readFileText,
  type ImportProgress,
} from '../importFile'

const file = (content: BlobPart, name = 'My Clippings.txt') => new File([content], name)
const VALID =
  'Faust (Goethe)\n- Ihre Markierung bei Position 1-2 | Hinzugefügt am Montag, 1. Januar 2024 10:00:00\n\nHallo\n==========\n'

async function codeOf(f: File) {
  try {
    await importClippingsFile(f)
  } catch (e) {
    return e instanceof ImportError ? e.code : 'other'
  }
  return 'ok'
}

describe('importClippingsFile', () => {
  it('lehnt zu große Dateien ab, ohne sie zu lesen', async () => {
    const big = new File([VALID], 'big.txt')
    Object.defineProperty(big, 'size', { value: MAX_FILE_BYTES + 1 })
    expect(await codeOf(big)).toBe('tooLarge')
  })

  it('liest eine gültige Datei und meldet den Fortschritt', async () => {
    const onProgress = vi.fn<(p: ImportProgress) => void>()
    const { result } = await importClippingsFile(file(VALID), onProgress)
    expect(result.books).toHaveLength(1)
    const phases = onProgress.mock.calls.map(([p]) => p.phase)
    expect(phases[0]).toBe('reading')
    expect(phases.at(-1)).toBe('parsing')
  })

  it('meldet leere Dateien', async () => {
    expect(await codeOf(file(''))).toBe('emptyFile')
    expect(await codeOf(file('  \n\n'))).toBe('emptyFile')
  })

  it('erkennt Binärdateien', async () => {
    expect(await codeOf(file(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0, 1, 2]), 'x.pdf'))).toBe(
      'notText',
    )
    expect(looksBinary('abc')).toBe(false)
  })

  it('meldet Textdateien ohne Kindle-Einträge', async () => {
    expect(await codeOf(file('Nur ein Einkaufszettel\nMilch\nBrot'))).toBe('notClippings')
  })
})

describe('readFileText', () => {
  it('meldet steigenden Fortschritt bis 1', async () => {
    const seen: number[] = []
    const text = await readFileText(file('äöü'.repeat(1000)), (f) => seen.push(f))
    expect(text).toBe('äöü'.repeat(1000))
    expect(seen.at(-1)).toBe(1)
    expect([...seen].sort((a, b) => a - b)).toEqual(seen)
  })
})
