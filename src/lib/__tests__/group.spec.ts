import { describe, expect, it } from 'vitest'
import {
  defaultGrouping,
  groupBooksByAuthor,
  groupByMonth,
  groupByPosition,
  groupClippings,
  positionStep,
  resolveGrouping,
} from '../group'
import { sortBooks } from '../sort'
import type { Book, Clipping } from '../types'

let counter = 0
function clip(start?: number, addedAt?: string): Clipping {
  return {
    index: counter++,
    bookId: 'b',
    type: 'highlight',
    location: start === undefined ? undefined : { start, end: start + 1 },
    addedAt: addedAt ? new Date(addedAt) : undefined,
    content: `Eintrag ${counter}`,
    notes: [],
  }
}

function book(title: string, author?: string, count = 1, last?: string): Book {
  const [vor, nach] = (author ?? '').split(' ')
  return {
    id: title,
    title,
    displayTitle: title,
    author: author ? `${nach}, ${vor}` : undefined,
    displayAuthor: author,
    clippings: Array.from({ length: count }, () => clip()),
    lastAddedAt: last ? new Date(last) : undefined,
  }
}

describe('groupBooksByAuthor', () => {
  const books = [
    book('Faust', 'Johann Goethe', 2, '2020-01-01T12:00:00'),
    book('Die Verwandlung', 'Franz Kafka', 1, '2021-01-01T12:00:00'),
    book('Egmont', 'Johann Goethe', 5, '2022-01-01T12:00:00'),
    book('Unbekanntes Werk', undefined, 1, '2023-01-01T12:00:00'),
    book('Ansichten', 'Anna Zweig', 1),
  ]

  it('fasst Bücher desselben Autors zusammen und sortiert Autoren nach Nachname', () => {
    const groups = groupBooksByAuthor(sortBooks(books, 'title'), 'title')
    expect(groups.map((g) => g.label)).toEqual([
      'Johann Goethe',
      'Franz Kafka',
      'Anna Zweig',
      'Autor unbekannt',
    ])
    expect(groups[0]!.books.map((b) => b.displayTitle)).toEqual(['Egmont', 'Faust'])
  })

  it('folgt bei anderer Sortierung dem ersten Buch jeder Gruppe, Unbekannt bleibt zuletzt', () => {
    const groups = groupBooksByAuthor(sortBooks(books, 'recent'), 'recent')
    expect(groups.map((g) => g.label)).toEqual([
      'Johann Goethe',
      'Franz Kafka',
      'Anna Zweig',
      'Autor unbekannt',
    ])
    const byCount = groupBooksByAuthor(sortBooks(books, 'count'), 'count')
    expect(byCount[0]!.label).toBe('Johann Goethe')
    expect(byCount.at(-1)!.label).toBe('Autor unbekannt')
  })

  it('liefert für eine leere Liste keine Gruppen', () => {
    expect(groupBooksByAuthor([], 'title')).toEqual([])
  })
})

describe('groupByMonth', () => {
  it('gruppiert nach Monat, neueste zuerst, chronologisch innerhalb, ohne Datum zuletzt', () => {
    const a = clip(10, '2024-01-20T10:00:00')
    const b = clip(20, '2024-03-02T10:00:00')
    const c = clip(30, '2024-01-05T10:00:00')
    const d = clip(40)
    const groups = groupByMonth([a, b, c, d])
    expect(groups.map((g) => g.label)).toEqual(['März 2024', 'Januar 2024', 'Ohne Datum'])
    expect(groups[1]!.clippings).toEqual([c, a])
    expect(groups[2]!.clippings).toEqual([d])
  })
})

describe('groupByPosition', () => {
  it('wählt die Schrittweite nach Buchlänge', () => {
    expect(positionStep([clip(900)])).toBe(100)
    expect(positionStep([clip(4000)])).toBe(500)
    expect(positionStep([clip(9000)])).toBe(1000)
    expect(positionStep([])).toBe(100)
  })

  it('bildet aufsteigende Bereiche und hängt Einträge ohne Position an', () => {
    const a = clip(250)
    const b = clip(30)
    const c = clip(299)
    const d = clip()
    const groups = groupByPosition([a, b, c, d])
    expect(groups.map((g) => g.label)).toEqual([
      'Position 0–99',
      'Position 200–299',
      'Ohne Position',
    ])
    expect(groups[1]!.clippings).toEqual([a, c])
  })

  it('formatiert große Positionen mit Tausenderpunkt', () => {
    const groups = groupByPosition([clip(1200), clip(9000)])
    expect(groups.map((g) => g.label)).toEqual(['Position 1.000–1.999', 'Position 9.000–9.999'])
  })
})

describe('Standard-Gliederung', () => {
  it('lässt kleine Bücher ungegliedert', () => {
    expect(defaultGrouping([clip(1, '2024-01-01T10:00:00'), clip(2, '2024-02-01T10:00:00')])).toBe(
      'none',
    )
  })

  it('nimmt Monate, wenn über mindestens drei Monate gelesen wurde, sonst Position', () => {
    const months = [
      '2024-01-05',
      '2024-02-05',
      '2024-03-05',
      '2024-03-06',
      '2024-03-07',
      '2024-03-08',
    ]
    expect(defaultGrouping(months.map((m, i) => clip(i, `${m}T10:00:00`)))).toBe('month')
    const oneDay = Array.from({ length: 6 }, (_, i) => clip(i, '2024-01-05T10:00:00'))
    expect(defaultGrouping(oneDay)).toBe('position')
  })

  it('übernimmt eine ausdrückliche Wahl', () => {
    const few = [clip(1)]
    expect(resolveGrouping('auto', few)).toBe('none')
    expect(resolveGrouping('month', few)).toBe('month')
  })

  it('groupClippings ohne Gliederung liefert eine Gruppe ohne Überschrift', () => {
    const items = [clip(5), clip(1)]
    const groups = groupClippings(items, 'none')
    expect(groups).toHaveLength(1)
    expect(groups[0]!.label).toBe('')
    expect(groups[0]!.clippings).toEqual(items)
  })
})
