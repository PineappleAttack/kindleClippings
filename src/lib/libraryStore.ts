/**
 * Speichert die geladene Clippings-Datei in IndexedDB. Anders als localStorage (meist etwa 5 MB)
 * erlaubt IndexedDB auch sehr große Bibliotheken. Alle Funktionen werfen nicht: Ist IndexedDB
 * nicht verfügbar (alter Browser, gesperrter Speicher), läuft die App ohne Speicherung weiter.
 */
import { safeGet, safeRemove } from './safeStorage'

export const DB_NAME = 'kindle-clippings'
const DB_VERSION = 1
const STORE = 'library'
/** Es gibt nur eine Bibliothek, sie liegt immer unter diesem Schlüssel. */
const RECORD_KEY = 'current'

/** Schlüssel der früheren Speicherung in localStorage, die beim ersten Laden übernommen wird. */
export const LEGACY_TEXT_KEY = 'kindle-clippings:raw'
export const LEGACY_NAME_KEY = 'kindle-clippings:name'

export interface StoredLibrary {
  /** Rohtext im Format der My Clippings.txt. */
  text: string
  /** Name der zuletzt geladenen Datei. */
  name: string | null
  /** Zeitpunkt der letzten Speicherung (ms seit 1970). */
  savedAt: number
}

let dbPromise: Promise<IDBDatabase> | null = null

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') throw new Error('IndexedDB nicht verfügbar')
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => {
      const db = request.result
      // Löscht ein anderer Tab die Datenbank, die Verbindung freigeben und später neu öffnen.
      db.onversionchange = () => {
        db.close()
        dbPromise = null
      }
      resolve(db)
    }
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('IndexedDB blockiert'))
  }).catch((e: unknown) => {
    dbPromise = null
    throw e
  })
  return dbPromise
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb()
  const tx = db.transaction(STORE, mode)
  const result = requestToPromise(run(tx.objectStore(STORE)))
  // Erst nach Abschluss der Transaktion ist ein Schreibvorgang wirklich gespeichert.
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error ?? new Error('Transaktion abgebrochen'))
  })
  return result
}

function isStoredLibrary(value: unknown): value is StoredLibrary {
  if (!value || typeof value !== 'object') return false
  const v = value as Partial<StoredLibrary>
  return typeof v.text === 'string' && (v.name === null || typeof v.name === 'string')
}

/** Speichert die Bibliothek. Gibt false zurück, wenn das nicht möglich war (z. B. Speicher voll). */
export async function saveLibrary(text: string, name: string | null): Promise<boolean> {
  try {
    const record: StoredLibrary = { text, name, savedAt: Date.now() }
    await withStore('readwrite', (s) => s.put(record, RECORD_KEY))
    return true
  } catch {
    return false
  }
}

/** Löscht die gespeicherte Bibliothek, auch eine noch nicht übernommene aus localStorage. */
export async function deleteLibrary(): Promise<void> {
  safeRemove(LEGACY_TEXT_KEY, LEGACY_NAME_KEY)
  try {
    await withStore('readwrite', (s) => s.delete(RECORD_KEY))
  } catch {
    // Nichts zu tun: Was nicht gespeichert werden kann, muss auch nicht gelöscht werden.
  }
}

/**
 * Übernimmt eine früher in localStorage gespeicherte Datei nach IndexedDB. Der alte Eintrag wird
 * erst gelöscht, wenn das Speichern geklappt hat; sonst bleibt er für den nächsten Versuch liegen.
 */
async function migrateFromLocalStorage(): Promise<StoredLibrary | null> {
  const text = safeGet(LEGACY_TEXT_KEY)
  if (!text) return null
  const name = safeGet(LEGACY_NAME_KEY)
  if (await saveLibrary(text, name)) safeRemove(LEGACY_TEXT_KEY, LEGACY_NAME_KEY)
  return { text, name, savedAt: Date.now() }
}

/** Liest die gespeicherte Bibliothek, oder null, wenn keine da ist. */
export async function loadLibrary(): Promise<StoredLibrary | null> {
  let stored: unknown
  try {
    stored = await withStore('readonly', (s) => s.get(RECORD_KEY))
  } catch {
    stored = undefined
  }
  if (isStoredLibrary(stored) && stored.text) {
    // Ein übrig gebliebener alter Eintrag (Löschen schlug früher fehl) wird nicht mehr gebraucht.
    safeRemove(LEGACY_TEXT_KEY, LEGACY_NAME_KEY)
    return stored
  }
  return migrateFromLocalStorage()
}

/** Schließt die Verbindung, damit Tests die Datenbank löschen können. */
export async function closeLibraryDb(): Promise<void> {
  const pending = dbPromise
  dbPromise = null
  try {
    ;(await pending)?.close()
  } catch {
    // Öffnen war schon fehlgeschlagen.
  }
}
