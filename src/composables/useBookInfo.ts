import { reactive, ref } from 'vue'
import { cacheKey, readCache, writeCache, COVER_CACHE_KEY, type CacheData } from '@/lib/coverCache'
import { fetchBookInfo, type BookInfo } from '@/lib/openLibrary'

const MAX_PARALLEL = 2
/** Nach einem Fehler werden eine Weile keine weiteren Anfragen gestellt, statt jedes Buch einzeln scheitern zu lassen. */
const ERROR_PAUSE_MS = 30_000

/** Bekannte Ergebnisse; null = bei Open Library nicht gefunden. Fehlt ein Schlüssel, ist noch nichts bekannt. */
const infos = reactive<Record<string, BookInfo | null>>({})
/** Offline oder Fehler beim letzten Versuch, nur für einen Hinweis in der Oberfläche. */
export const coverProblem = ref<'offline' | 'error' | null>(null)
/** Zählt hoch, wenn ein neuer Versuch sinnvoll ist (wieder online). Cover-Komponenten fragen dann erneut an. */
export const retryTick = ref(0)
let pausedUntil = 0

const queued: { key: string; title: string; author?: string }[] = []
const pending = new Set<string>()
let running = 0
let loadedFromStorage = false
let cache: CacheData = {}

function loadCache() {
  if (loadedFromStorage) return
  loadedFromStorage = true
  try {
    cache = readCache(localStorage)
  } catch {
    cache = {}
  }
}

function persist() {
  try {
    writeCache(localStorage, cache)
  } catch {
    // Kein Zugriff auf localStorage: Ergebnisse gelten nur bis zum Neuladen.
  }
}

async function worker() {
  while (running < MAX_PARALLEL && queued.length) {
    const job = queued.shift()!
    running++
    void run(job).finally(() => {
      running--
      void worker()
    })
  }
}

async function run(job: { key: string; title: string; author?: string }) {
  try {
    const info = await fetchBookInfo(job.title, job.author)
    infos[job.key] = info
    cache[job.key] = { at: Date.now(), info }
    persist()
    coverProblem.value = null
  } catch {
    // Netzwerk- oder Serverfehler: nicht speichern, beim nächsten Aktivieren erneut versuchen.
    coverProblem.value = navigator.onLine === false ? 'offline' : 'error'
    pausedUntil = Date.now() + ERROR_PAUSE_MS
    for (const waiting of queued.splice(0)) pending.delete(waiting.key)
    setTimeout(() => retryTick.value++, ERROR_PAUSE_MS)
  } finally {
    pending.delete(job.key)
  }
}

/** Gibt die bekannten Infos zurück (reaktiv) und stößt bei Bedarf eine Suche an. */
export function requestBookInfo(title: string, author?: string): BookInfo | null | undefined {
  loadCache()
  const key = cacheKey(title, author)
  if (key in infos) return infos[key]
  const hit = cache[key]
  if (hit) {
    infos[key] = hit.info
    return hit.info
  }
  if (pending.has(key)) return undefined
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    coverProblem.value = 'offline'
    return undefined
  }
  if (Date.now() < pausedUntil) return undefined
  pending.add(key)
  queued.push({ key, title, author })
  void worker()
  return undefined
}

/** Liest nur, was schon bekannt ist, ohne eine Anfrage zu starten. */
export function peekBookInfo(title: string, author?: string): BookInfo | null | undefined {
  loadCache()
  const key = cacheKey(title, author)
  if (key in infos) return infos[key]
  return cache[key]?.info
}

export function clearBookInfoCache() {
  for (const key of Object.keys(infos)) delete infos[key]
  cache = {}
  queued.length = 0
  coverProblem.value = null
  pausedUntil = 0
  retryTick.value++ // sichtbare Cover fragen neu an
  try {
    localStorage.removeItem(COVER_CACHE_KEY)
  } catch {
    // ignorieren
  }
}

if (typeof window !== 'undefined') {
  // Zurück online: Hinweis entfernen. Neue Anfragen starten, sobald Cover wieder sichtbar werden.
  window.addEventListener('online', () => {
    pausedUntil = 0
    coverProblem.value = null
    retryTick.value++
  })
}
