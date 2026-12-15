import type { ParseResult } from './parseClippings'
import { parseInWorker } from './parseInWorker'

/** Warum eine Datei nicht als Clippings-Datei geladen werden konnte. */
export type ImportErrorCode = 'emptyFile' | 'tooLarge' | 'notText' | 'notClippings' | 'read'

/** Größte erlaubte Datei. Echte Clippings-Dateien sind meist unter 5 MB groß. */
export const MAX_FILE_BYTES = 50 * 1024 * 1024

export class ImportError extends Error {
  constructor(public readonly code: ImportErrorCode) {
    super(code)
    this.name = 'ImportError'
  }
}

export interface ImportProgress {
  phase: 'reading' | 'parsing'
  /** Anteil 0 bis 1 beim Lesen; beim Auswerten unbekannt. */
  fraction: number
}

/** Gibt dem Browser Zeit, den neuen Zustand zu zeichnen, bevor weitergearbeitet wird. */
export const nextFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

/** Liest eine Datei in Stücken als UTF-8-Text und meldet den Fortschritt. */
export async function readFileText(
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<string> {
  if (typeof file.stream !== 'function' || !file.size) {
    onProgress?.(1)
    return file.text()
  }
  const reader = file.stream().getReader()
  const decoder = new TextDecoder('utf-8')
  let text = ''
  let read = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    read += value.byteLength
    text += decoder.decode(value, { stream: true })
    onProgress?.(Math.min(1, read / file.size))
  }
  text += decoder.decode()
  return text
}

/** Binärdateien (PDF, EPUB, Bilder …) enthalten Nullbytes, Textdateien nicht. */
export function looksBinary(text: string): boolean {
  return text.slice(0, 4096).includes('\u0000')
}

/**
 * Liest und prüft eine Clippings-Datei. Wirft einen ImportError mit passendem Code,
 * damit die Oberfläche eine verständliche Meldung zeigen kann.
 */
export async function importClippingsFile(
  file: File,
  onProgress?: (progress: ImportProgress) => void,
): Promise<{ text: string; result: ParseResult }> {
  if (file.size > MAX_FILE_BYTES) throw new ImportError('tooLarge')
  let text: string
  try {
    onProgress?.({ phase: 'reading', fraction: 0 })
    text = await readFileText(file, (fraction) => onProgress?.({ phase: 'reading', fraction }))
  } catch {
    throw new ImportError('read')
  }
  if (!text.trim()) throw new ImportError('emptyFile')
  if (looksBinary(text)) throw new ImportError('notText')

  onProgress?.({ phase: 'parsing', fraction: 1 })
  await nextFrame()
  const result = await parseInWorker(text)
  if (!result.books.length) throw new ImportError('notClippings')
  return { text, result }
}
