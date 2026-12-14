import type { Clipping, ClippingType } from './types'

const dateFormat = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' })

export function formatDate(date?: Date): string {
  return date ? dateFormat.format(date) : ''
}

export const TYPE_LABELS: Record<ClippingType, string> = {
  highlight: 'Markierung',
  note: 'Notiz',
  bookmark: 'Lesezeichen',
  unknown: 'Eintrag',
}

export function formatPosition(c: Clipping): string {
  const parts: string[] = []
  if (c.page) parts.push(`Seite ${c.page}`)
  if (c.location) {
    const { start, end } = c.location
    parts.push(`Position ${start === end ? start : `${start}–${end}`}`)
  }
  return parts.join(' · ')
}

export function pluralize(n: number, one: string, many: string): string {
  return `${n.toLocaleString('de-DE')} ${n === 1 ? one : many}`
}
