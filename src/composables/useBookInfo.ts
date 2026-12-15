import { reactive, ref } from 'vue'
import { cacheKey, readCache, writeCache, COVER_CACHE_KEY, type CacheData } from '@/lib/coverCache'
import { fetchBookInfo, type BookInfo } from '@/lib/openLibrary'
import { safeRemove } from '@/lib/safeStorage'

const MAX_PARALLEL = 2
/** Nach einem Fehler werden eine Weile keine weiteren Anfragen gestellt, statt jedes Buch einzeln scheitern zu lassen. */
const ERROR_PAUSE_MS = 30_000

/** Bekannte Ergebnisse; null = bei Open Library nicht gefunden. Fehlt ein Schlüssel, ist noch nichts bekannt. */
const infos = reactive<Record<string, BookInfo | null>>({})
/** Offline oder Fehler beim letzten Versuch, nur für einen Hinweis in der Oberfläche. */
export const coverProblem = ref<'offline' | 'error' | null>(null)
/** Zählt hoch, wenn ein neuer Versuch sinnvoll ist (wieder online). Cover-Komponenten fragen dann erneut an. */
export const retryTick = ref(0)

interface Job {
  key: string
  title: string
  author?: string
}

/** Laufzeitzustand der Abfragen, an einer Stelle gebündelt, damit er sich zurücksetzen lässt. */
const state = {
  /** Bis dahin (ms-Zeitstempel) werden nach einem Fehler keine Anfragen gestellt. */
  pausedUntil: 0,
  queued: [] as Job[],
  pending: new Set<string>(),
  running: 0,
  loadedFromStorage: false,
  cache: {} as CacheData,
}

/** Setzt Warteschlange, Pause und Zwischenspeicher zurück (die bekannten Infos bleiben unberührt). */
function resetState() {
  state.pausedUntil = 0
  state.queued.length = 0
  state.cache = {}
}

function loadCache() {
  if (state.loadedFromStorage) return
  state.loadedFromStorage = true
  try {
    state.cache = readCache(localStorage)
  } catch {
    state.cache = {}
  }
}

function persist() {
  try {
    writeCache(localStorage, state.cache)
  } catch {
    // Kein Zugriff auf localStorage: Ergebnisse gelten nur bis zum Neuladen.
  }
}

async function worker() {
  while (state.running < MAX_PARALLEL && state.queued.length) {
    const job = state.queued.shift()!
    state.running++
    void run(job).finally(() => {
      state.running--
      void worker()
    })
  }
}

async function run(job: Job) {
  try {
    const info = await fetchBookInfo(job.title, job.author)
    infos[job.key] = info
    state.cache[job.key] = { at: Date.now(), info }
    persist()
    coverProblem.value = null
  } catch {
    // Netzwerk- oder Serverfehler: nicht speichern, beim nächsten Aktivieren erneut versuchen.
    coverProblem.value = navigator.onLine === false ? 'offline' : 'error'
    state.pausedUntil = Date.now() + ERROR_PAUSE_MS
    for (const waiting of state.queued.splice(0)) state.pending.delete(waiting.key)
    setTimeout(() => retryTick.value++, ERROR_PAUSE_MS)
  } finally {
    state.pending.delete(job.key)
  }
}

/** Gibt die bekannten Infos zurück (reaktiv) und stößt bei Bedarf eine Suche an. */
export function requestBookInfo(title: string, author?: string): BookInfo | null | undefined {
  loadCache()
  const key = cacheKey(title, author)
  if (key in infos) return infos[key]
  const hit = state.cache[key]
  if (hit) {
    infos[key] = hit.info
    return hit.info
  }
  if (state.pending.has(key)) return undefined
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    coverProblem.value = 'offline'
    return undefined
  }
  if (Date.now() < state.pausedUntil) return undefined
  state.pending.add(key)
  state.queued.push({ key, title, author })
  void worker()
  return undefined
}

/** Liest nur, was schon bekannt ist, ohne eine Anfrage zu starten. */
export function peekBookInfo(title: string, author?: string): BookInfo | null | undefined {
  loadCache()
  const key = cacheKey(title, author)
  if (key in infos) return infos[key]
  return state.cache[key]?.info
}

export function clearBookInfoCache() {
  for (const key of Object.keys(infos)) delete infos[key]
  resetState()
  coverProblem.value = null
  retryTick.value++ // sichtbare Cover fragen neu an
  safeRemove(COVER_CACHE_KEY)
}

if (typeof window !== 'undefined') {
  // Zurück online: Hinweis entfernen. Neue Anfragen starten, sobald Cover wieder sichtbar werden.
  window.addEventListener('online', () => {
    state.pausedUntil = 0
    coverProblem.value = null
    retryTick.value++
  })
}
