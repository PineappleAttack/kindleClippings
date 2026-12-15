import { computed, shallowRef } from 'vue'
import { importClippingsFile, type ImportProgress } from '@/lib/importFile'
import { parseClippings, type ParseResult } from '@/lib/parseClippings'
import { SAMPLE_CLIPPINGS } from '@/lib/sampleData'
import { safeGet, safeRemove, safeSet } from '@/lib/safeStorage'

const STORAGE_KEY = 'kindle-clippings:raw'
const NAME_KEY = 'kindle-clippings:name'

const result = shallowRef<ParseResult | null>(null)
const fileName = shallowRef<string | null>(null)
const persisted = shallowRef(false)
const isSample = shallowRef(false)
/** Gesetzt, solange eine Datei gelesen und ausgewertet wird. */
const importing = shallowRef<ImportProgress | null>(null)
/** Ob der gespeicherte Stand schon geladen wurde (zurücksetzbar, damit Tests neu starten können). */
const restored = shallowRef(false)

function load(text: string, name: string | null) {
  result.value = parseClippings(text)
  fileName.value = name
  isSample.value = false
}

function restore() {
  if (restored.value) return
  restored.value = true
  const text = safeGet(STORAGE_KEY)
  if (!text) return
  load(text, safeGet(NAME_KEY))
  persisted.value = true
}

/** Speichert die Datei im Browser. Gibt false zurück, wenn sie nicht gespeichert werden konnte. */
function persist(text: string, name: string): boolean {
  if (safeSet(STORAGE_KEY, text) && safeSet(NAME_KEY, name)) return true
  // Die alte Datei entfernen, sonst erscheint sie beim nächsten Besuch wieder.
  forget()
  return false
}

function forget() {
  safeRemove(STORAGE_KEY, NAME_KEY)
}

/** Setzt den gemeinsamen Zustand zurück, sodass der nächste Aufruf den Speicher neu liest. */
export function resetLibraryState() {
  result.value = null
  fileName.value = null
  persisted.value = false
  isSample.value = false
  importing.value = null
  restored.value = false
}

/** Gemeinsamer Zustand der geladenen Clippings-Datei, im Browser gespeichert. */
export function useLibrary() {
  restore()

  /** Zeigt Beispieldaten, ohne sie zu speichern. */
  function loadSample() {
    load(SAMPLE_CLIPPINGS, 'Beispieldaten')
    isSample.value = true
    persisted.value = false
  }

  async function importFile(file: File) {
    importing.value = { phase: 'reading', fraction: 0 }
    let text: string
    try {
      // Erst prüfen, dann übernehmen: Eine ungültige Datei lässt die geladene Bibliothek unberührt.
      const imported = await importClippingsFile(file, (p) => (importing.value = p))
      text = imported.text
      result.value = imported.result
      fileName.value = file.name
      isSample.value = false
    } finally {
      importing.value = null
    }
    // Zu große Dateien werden trotzdem angezeigt, nur ohne Speicherung.
    persisted.value = persist(text, file.name)
  }

  function clear() {
    result.value = null
    fileName.value = null
    persisted.value = false
    isSample.value = false
    forget()
  }

  const books = computed(() => result.value?.books ?? [])

  return {
    result,
    books,
    fileName,
    persisted,
    isSample,
    importing,
    loadSample,
    importFile,
    clear,
    findBook: (id: string) => books.value.find((b) => b.id === id),
  }
}
