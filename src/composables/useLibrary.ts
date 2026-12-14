import { computed, shallowRef } from 'vue'
import { importClippingsFile, type ImportProgress } from '@/lib/importFile'
import { parseClippings, type ParseResult } from '@/lib/parseClippings'
import { SAMPLE_CLIPPINGS } from '@/lib/sampleData'

const STORAGE_KEY = 'kindle-clippings:raw'
const NAME_KEY = 'kindle-clippings:name'

const result = shallowRef<ParseResult | null>(null)
const fileName = shallowRef<string | null>(null)
const persisted = shallowRef(false)
const isSample = shallowRef(false)
/** Gesetzt, solange eine Datei gelesen und ausgewertet wird. */
const importing = shallowRef<ImportProgress | null>(null)
let restored = false

function load(text: string, name: string | null) {
  result.value = parseClippings(text)
  fileName.value = name
  isSample.value = false
}

function restore() {
  if (restored) return
  restored = true
  try {
    const text = localStorage.getItem(STORAGE_KEY)
    if (text) {
      load(text, localStorage.getItem(NAME_KEY))
      persisted.value = true
    }
  } catch {
    // Kein Zugriff auf localStorage (z. B. privater Modus): einfach ohne Speicherung weiter.
  }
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
    try {
      localStorage.setItem(STORAGE_KEY, text)
      localStorage.setItem(NAME_KEY, file.name)
      persisted.value = true
    } catch {
      // Datei zu groß für localStorage: Anzeige funktioniert trotzdem, nur ohne Speicherung.
      // Die alte Datei entfernen, sonst erscheint sie beim nächsten Besuch wieder.
      persisted.value = false
      try {
        localStorage.removeItem(STORAGE_KEY)
        localStorage.removeItem(NAME_KEY)
      } catch {
        // ignorieren
      }
    }
  }

  function clear() {
    result.value = null
    fileName.value = null
    persisted.value = false
    isSample.value = false
    try {
      localStorage.removeItem(STORAGE_KEY)
      localStorage.removeItem(NAME_KEY)
    } catch {
      // ignorieren
    }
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
