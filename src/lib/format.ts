import { intlLocale, t } from '@/i18n'
import type { Clipping, ClippingType } from './types'

export function formatDate(date?: Date): string {
  return date
    ? new Intl.DateTimeFormat(intlLocale.value, { dateStyle: 'medium', timeStyle: 'short' }).format(
        date,
      )
    : ''
}

export function typeLabel(type: ClippingType): string {
  return t(`type.${type}`)
}

export function formatPosition(c: Clipping): string {
  const parts: string[] = []
  if (c.page) parts.push(t('position.page', { page: c.page }))
  if (c.location) {
    const { start, end } = c.location
    parts.push(t('position.location', { location: start === end ? start : `${start}–${end}` }))
  }
  return parts.join(' · ')
}

export function countBooks(n: number): string {
  return t('count.books', { n })
}

export function countClippings(n: number): string {
  return t('count.clippings', { n })
}
