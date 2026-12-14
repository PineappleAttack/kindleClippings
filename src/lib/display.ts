const EXTENSION = /\.(mobi|azw3?|epub|pdf|txt|kfx)$/i
// "(German Edition)", "(English Edition)", "(Kindle Edition)", "(Deutsche Ausgabe)" …
const EDITION = /\s*[([](?:[^()[\]]*\b(?:edition|ausgabe)|kindle[^()[\]]*)[)\]]\s*$/i

/** Entfernt Dateiendungen und Editionszusätze, die Kindle an Titel hängt. */
export function cleanTitle(title: string): string {
  let t = title.trim()
  let previous: string
  do {
    previous = t
    t = t.replace(EXTENSION, '').replace(EDITION, '').trim()
  } while (t !== previous)
  return t || title.trim()
}

/** "Martin, George R.R." wird zu "George R.R. Martin". Mehrere Autoren bleiben unverändert. */
export function cleanAuthor(author?: string): string | undefined {
  if (!author) return undefined
  const m = /^([^,;]+),\s*([^,;]+)$/.exec(author.trim())
  return m ? `${m[2]!.trim()} ${m[1]!.trim()}` : author.trim()
}

export function initials(title: string): string {
  const words = title
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0)
  const first = words[0]?.[0] ?? '?'
  const second = words.length > 1 ? words[1]![0]! : ''
  return (first + second).toUpperCase()
}

/** Stabile Farbe (Hue 0–359) aus dem Titel, damit jedes Buch wiedererkennbar bleibt. */
export function hueFor(text: string): number {
  let h = 0
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)!) >>> 0
  return h % 360
}
