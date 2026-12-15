/**
 * localStorage ohne Ausnahmen: Im privaten Modus oder bei vollem Speicher wirft der Zugriff,
 * die App soll dann einfach ohne Speicherung weiterlaufen.
 */

export function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** Gibt false zurück, wenn nicht gespeichert werden konnte. */
export function safeSet(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

export function safeRemove(...keys: string[]): void {
  for (const key of keys) {
    try {
      localStorage.removeItem(key)
    } catch {
      // Nichts zu tun: Was nicht gespeichert werden kann, muss auch nicht gelöscht werden.
    }
  }
}
