import { computed, shallowRef } from 'vue'
import { importClippingsFile, nextFrame, type ImportProgress } from '@/lib/importFile'
import { deleteLibrary, loadLibrary, saveLibrary } from '@/lib/libraryStore'
import { mergeClippingTexts } from '@/lib/mergeClippings'
import { parseClippings, type ParseResult } from '@/lib/parseClippings'
import { parseInWorker } from '@/lib/parseInWorker'
import { SAMPLE_CLIPPINGS } from '@/lib/sampleData'

export type ImportMode = 'replace' | 'merge'

/** Ergebnis des letzten Imports, für eine kurze Rückmeldung in der Oberfläche. */
export interface ImportSummary {
  mode: ImportMode
  /** Neu hinzugekommene Einträge (beim Ersetzen alle Einträge der Datei). */
  added: number
}

const result = shallowRef<ParseResult | null>(null)
const fileName = shallowRef<string | null>(null)
const persisted = shallowRef(false)
const isSample = shallowRef(false)
/** Gesetzt, solange eine Datei gelesen und ausgewertet wird. */
const importing = shallowRef<ImportProgress | null>(null)
/** Solange die gespeicherte Bibliothek noch gelesen wird. */
const restoring = shallowRef(false)
const lastImport = shallowRef<ImportSummary | null>(null)

/** Rohtext der angezeigten Bibliothek (nicht bei Beispieldaten), Grundlage zum Zusammenführen. */
let currentText: string | null = null
/** Laufendes oder abgeschlossenes Laden des gespeicherten Stands; null = noch nicht gestartet. */
let restorePromise: Promise<void> | null = null
/** Wird bei jeder Änderung erhöht, damit ein verspätetes Laden nichts Neueres überschreibt. */
let generation = 0

function restore(): Promise<void> {
  if (restorePromise) return restorePromise
  const gen = generation
  restoring.value = true
  restorePromise = (async () => {
    try {
      const stored = await loadLibrary()
      if (!stored || gen !== generation) return
      let parsed: ParseResult
      try {
        parsed = await parseInWorker(stored.text)
      } catch {
        parsed = parseClippings(stored.text)
      }
      if (gen !== generation) return
      result.value = parsed
      fileName.value = stored.name
      isSample.value = false
      currentText = stored.text
      persisted.value = true
    } catch {
      // Unlesbarer gespeicherter Stand: so starten, als wäre nichts gespeichert.
    } finally {
      if (gen === generation) restoring.value = false
    }
  })()
  return restorePromise
}

/** Setzt den gemeinsamen Zustand zurück, sodass der nächste Aufruf den Speicher neu liest. */
export function resetLibraryState() {
  generation++
  result.value = null
  fileName.value = null
  persisted.value = false
  isSample.value = false
  importing.value = null
  restoring.value = false
  lastImport.value = null
  currentText = null
  restorePromise = null
}

/** Gemeinsamer Zustand der geladenen Clippings-Datei, im Browser (IndexedDB) gespeichert. */
export function useLibrary() {
  const ready = restore()

  /** Zeigt Beispieldaten, ohne sie zu speichern. */
  function loadSample() {
    generation++
    restoring.value = false
    result.value = parseClippings(SAMPLE_CLIPPINGS)
    fileName.value = 'Beispieldaten'
    isSample.value = true
    persisted.value = false
    lastImport.value = null
    currentText = null
  }

  /**
   * Lädt eine Clippings-Datei. Mit "merge" werden ihre Einträge zur vorhandenen Bibliothek
   * hinzugefügt (doppelte nur einmal), sonst ersetzt sie die Bibliothek.
   */
  async function importFile(file: File, mode: ImportMode = 'replace') {
    importing.value = { phase: 'reading', fraction: 0 }
    lastImport.value = null
    let text: string
    let summary: ImportSummary
    try {
      // Zuerst den gespeicherten Stand abwarten, sonst fehlt beim Zusammenführen die Grundlage.
      await ready
      // Erst prüfen, dann übernehmen: Eine ungültige Datei lässt die geladene Bibliothek unberührt.
      const imported = await importClippingsFile(file, (p) => (importing.value = p))
      const base = mode === 'merge' ? currentText : null
      if (base) {
        const merged = mergeClippingTexts(base, imported.text)
        text = merged.text
        summary = { mode, added: merged.added }
        if (merged.added) {
          importing.value = { phase: 'parsing', fraction: 1 }
          await nextFrame()
          result.value = await parseInWorker(text)
        }
      } else {
        text = imported.text
        summary = { mode: 'replace', added: imported.result.entryCount }
        result.value = imported.result
      }
      if (summary.mode === 'merge' && !summary.added) {
        // Nichts Neues: Bibliothek, Dateiname und Speicher bleiben, wie sie sind.
        lastImport.value = summary
        return
      }
      generation++
      fileName.value = file.name
      isSample.value = false
      currentText = text
    } finally {
      importing.value = null
    }
    lastImport.value = summary
    const saved = await saveLibrary(text, file.name)
    // Zu große Bibliotheken werden trotzdem angezeigt, nur ohne Speicherung. Eine ersetzte alte
    // Datei wird entfernt, sonst erscheint sie beim nächsten Besuch wieder; beim Zusammenführen
    // bleibt der bisherige Stand gespeichert, da er eine Teilmenge des neuen ist.
    if (!saved && summary.mode === 'replace') await deleteLibrary()
    persisted.value = saved
  }

  function clear() {
    generation++
    restoring.value = false
    result.value = null
    fileName.value = null
    persisted.value = false
    isSample.value = false
    lastImport.value = null
    currentText = null
    return deleteLibrary()
  }

  const books = computed(() => result.value?.books ?? [])

  return {
    result,
    books,
    fileName,
    persisted,
    isSample,
    importing,
    restoring,
    lastImport,
    /** Erfüllt, sobald der gespeicherte Stand gelesen wurde. */
    ready,
    loadSample,
    importFile,
    clear,
    findBook: (id: string) => books.value.find((b) => b.id === id),
  }
}
