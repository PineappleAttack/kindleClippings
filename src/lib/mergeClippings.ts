import { normalizeText } from './parseClippings'

const SEPARATOR_LINE = '=========='
const SEPARATOR = /^={10}\s*$/m

/** Zerlegt eine Clippings-Datei in ihre Einträge (ohne Trennzeilen, ohne leere Blöcke). */
function splitEntries(text: string): string[] {
  return normalizeText(text)
    .split(SEPARATOR)
    .map((block) => block.trim())
    .filter(Boolean)
}

/** Vergleichsschlüssel: Unterschiede in Leerzeichen am Zeilenende zählen nicht. */
function entryKey(entry: string): string {
  return entry
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
}

export interface MergeResult {
  /** Zusammengeführter Text im Format der My Clippings.txt. */
  text: string
  /** Einträge aus der neuen Datei, die noch nicht vorhanden waren. */
  added: number
}

/**
 * Hängt die Einträge einer neuen Clippings-Datei an die bestehende Bibliothek an.
 * Wörtlich gleiche Einträge werden nur einmal übernommen. Das ist der Normalfall, denn der Kindle
 * schreibt neue Markierungen ans Ende derselben Datei. Erweiterte oder gekürzte Markierungen
 * fasst später der Parser zusammen (die neuere Fassung gewinnt).
 */
export function mergeClippingTexts(existing: string, incoming: string): MergeResult {
  const entries = splitEntries(existing)
  const seen = new Set(entries.map(entryKey))
  let added = 0
  for (const entry of splitEntries(incoming)) {
    const key = entryKey(entry)
    if (seen.has(key)) continue
    seen.add(key)
    entries.push(entry)
    added++
  }
  const text = entries.map((e) => `${e}\n${SEPARATOR_LINE}\n`).join('')
  return { text, added }
}
