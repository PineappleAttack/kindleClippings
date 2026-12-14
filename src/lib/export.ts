import type { Book, Clipping } from './types'
import { t } from '@/i18n'
import { formatPosition, typeLabel } from './format'

function bookLabel(book: Book): string {
  return book.displayAuthor ? `${book.displayTitle} – ${book.displayAuthor}` : book.displayTitle
}

/** Text zum Kopieren: Zitat plus Quelle. */
export function clippingToText(book: Book, clipping: Clipping): string {
  const lines: string[] = []
  if (clipping.content) lines.push(`„${clipping.content}“`)
  for (const note of clipping.notes) lines.push(`${t('export.note')} ${note.content}`)
  const position = formatPosition(clipping)
  lines.push(`— ${bookLabel(book)}${position ? ` (${position})` : ''}`)
  return lines.join('\n\n')
}

/** Ganzes Buch als Markdown, z. B. für Obsidian oder Notion. */
export function bookToMarkdown(book: Book): string {
  const out: string[] = [`# ${book.displayTitle}`]
  if (book.displayAuthor) out.push(`*${book.displayAuthor}*`)
  for (const c of book.clippings) {
    const position = formatPosition(c)
    const text = c.content
      .split('\n')
      .map((l) => `> ${l}`)
      .join('\n')
    const parts: string[] = []
    if (c.content) parts.push(text)
    else parts.push(`**${typeLabel(c.type)}**`)
    for (const n of c.notes) parts.push(`**${t('export.note')}** ${n.content.replace(/\n/g, ' ')}`)
    if (position) parts.push(`— ${position}`)
    out.push(parts.join('\n\n'))
  }
  return out.join('\n\n') + '\n'
}

export function markdownFileName(book: Book): string {
  const base = book.displayTitle
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return `${base || t('book.fallbackName')}.md`
}
