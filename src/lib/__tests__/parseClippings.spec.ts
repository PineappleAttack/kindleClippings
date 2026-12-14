import { describe, it, expect } from 'vitest'
import {
  parseClippings,
  parseLocation,
  parseMeta,
  parsePage,
  parseTitleLine,
  parseType,
} from '../parseClippings'
import { parseKindleDate } from '../parseDate'

import de from './fixtures/de.txt?raw'
import en from './fixtures/en.txt?raw'
import mixed from './fixtures/mixed.txt?raw'

const fixtures: Record<string, string> = { 'de.txt': de, 'en.txt': en, 'mixed.txt': mixed }
const fixture = (name: string) => fixtures[name]!

describe('parseTitleLine', () => {
  it('trennt Titel und Autor aus der letzten Klammer', () => {
    expect(parseTitleLine('Moby Dick: or, the White Whale (Melville, Herman)')).toEqual({
      title: 'Moby Dick: or, the White Whale',
      author: 'Melville, Herman',
    })
  })

  it('behält Klammern im Titel', () => {
    expect(parseTitleLine('Dune (Dune Chronicles, Book 1) (Herbert, Frank)')).toEqual({
      title: 'Dune (Dune Chronicles, Book 1)',
      author: 'Herbert, Frank',
    })
  })

  it('kommt ohne Autor aus und entfernt BOMs', () => {
    expect(parseTitleLine('﻿Untitled Document')).toEqual({ title: 'Untitled Document' })
  })
})

describe('Kopfzeile', () => {
  it.each([
    ['Ihre Markierung auf Seite 32 | bei Position 433-434', 'highlight'],
    ['Ihre Notiz bei Position 182', 'note'],
    ['Ihr Lesezeichen Position 120', 'bookmark'],
    ['Your Highlight on page 1 | Location 5-6', 'highlight'],
    ['Your Note at location 23', 'note'],
    ['Your Bookmark on page 4 | location 50', 'bookmark'],
    ['Something else', 'unknown'],
  ])('erkennt den Typ in "%s"', (meta, type) => {
    expect(parseType(meta)).toBe(type)
  })

  it('liest Positionen und Bereiche', () => {
    expect(parseLocation('bei Position 433-434')).toEqual({ start: 433, end: 434 })
    expect(parseLocation('Ihr Lesezeichen Position 120')).toEqual({ start: 120, end: 120 })
    expect(parseLocation('on Location 2000-2001')).toEqual({ start: 2000, end: 2001 })
  })

  it('erweitert abgekürzte Bereichsenden', () => {
    expect(parseLocation('Highlight Loc. 1234-36')).toEqual({ start: 1234, end: 1236 })
  })

  it('nimmt bei doppelter Angabe die letzte Position', () => {
    expect(parseLocation('Your Highlight at location 512 | location 512-514')).toEqual({
      start: 512,
      end: 514,
    })
  })

  it('liest Seiten, auch römische', () => {
    expect(parsePage('Ihre Markierung auf Seite 32 | bei Position 1')).toBe('32')
    expect(parsePage('Your Highlight on page xiv | location 3')).toBe('xiv')
    expect(parsePage('Ihre Markierung bei Position 5-6')).toBeUndefined()
  })

  it('liest das Datum aus der ganzen Kopfzeile', () => {
    const meta = parseMeta(
      'Ihre Markierung auf Seite 32 | bei Position 433-434 | Hinzugefügt am Samstag, 14. Mai 2016 14:03:23',
    )
    expect(meta.addedAt).toEqual(new Date(2016, 4, 14, 14, 3, 23))
  })
})

describe('parseKindleDate', () => {
  it.each([
    ['Samstag, 14. Mai 2016 14:03:23', new Date(2016, 4, 14, 14, 3, 23)],
    ['Mittwoch, 6. November 2019 um 10:12:33 Uhr', new Date(2019, 10, 6, 10, 12, 33)],
    ['Montag, 3. März 2025 09:15:00', new Date(2025, 2, 3, 9, 15, 0)],
    ['Sunday, 2 February 2020 10:00:00', new Date(2020, 1, 2, 10, 0, 0)],
    ['Sunday, February 2, 2020 10:00:00 PM', new Date(2020, 1, 2, 22, 0, 0)],
    ['Monday, February 3, 2020 12:05:00 AM', new Date(2020, 1, 3, 0, 5, 0)],
    ['Friday, May 13, 2016 12:30:00 PM', new Date(2016, 4, 13, 12, 30, 0)],
  ])('liest "%s"', (text, expected) => {
    expect(parseKindleDate(text)).toEqual(expected)
  })

  it('gibt undefined bei unbekanntem Format', () => {
    expect(parseKindleDate('irgendwann')).toBeUndefined()
  })
})

describe('parseClippings mit deutscher Datei (BOM, CRLF)', () => {
  const result = parseClippings(fixture('de.txt'))
  const byTitle = (t: string) => result.books.find((b) => b.title === t)!

  it('findet alle Bücher, alphabetisch sortiert', () => {
    expect(result.entryCount).toBe(8)
    expect(result.skipped).toBe(0)
    expect(result.books.map((b) => b.title)).toEqual([
      'Die Verwandlung',
      'Faust',
      'Moby Dick: or, the White Whale',
    ])
  })

  it('sortiert Einträge nach Position und erhält mehrzeiligen Text', () => {
    const faust = byTitle('Faust')
    expect(faust.author).toBe('Goethe, Johann Wolfgang von')
    expect(faust.clippings.map((c) => c.type)).toEqual(['highlight', 'bookmark', 'bookmark'])
    expect(faust.clippings[0]!.content).toBe(
      'Da steh ich nun, ich armer Tor!\nUnd bin so klug als wie zuvor.',
    )
    expect(faust.clippings[1]!.page).toBe('15')
    expect(faust.clippings[2]!.content).toBe('')
  })

  it('fasst erweiterte Markierungen zusammen und behält die neuere', () => {
    const moby = byTitle('Moby Dick: or, the White Whale')
    const highlights = moby.clippings.filter((c) => c.type === 'highlight')
    expect(highlights.map((c) => c.content)).toEqual([
      'It is a way I have of driving off the spleen.',
      'Call me Ishmael.',
    ])
  })

  it('hängt Notizen an die passende Markierung', () => {
    const moby = byTitle('Moby Dick: or, the White Whale')
    expect(moby.clippings.some((c) => c.type === 'note')).toBe(false)
    const ishmael = moby.clippings.find((c) => c.content === 'Call me Ishmael.')!
    expect(ishmael.notes.map((n) => n.content)).toEqual(['Berühmter erster Satz'])
  })

  it('merkt sich das letzte Datum pro Buch', () => {
    expect(byTitle('Faust').lastAddedAt).toEqual(new Date(2019, 10, 7, 8, 0, 0))
  })
})

describe('parseClippings mit englischer Datei', () => {
  const result = parseClippings(fixture('en.txt'))

  it('liest Typen, Seiten und Positionen', () => {
    const pride = result.books.find((b) => b.title === 'Pride and Prejudice')!
    expect(pride.clippings).toHaveLength(2)
    const [highlight, bookmark] = pride.clippings
    expect(highlight!.page).toBe('1')
    expect(highlight!.location).toEqual({ start: 5, end: 6 })
    expect(highlight!.notes[0]!.content).toBe('Famous opening')
    expect(bookmark!.type).toBe('bookmark')
  })

  it('kommt mit Büchern ohne Autor und abgekürzten Bereichen klar', () => {
    const untitled = result.books.find((b) => b.title === 'Untitled Document')!
    expect(untitled.author).toBeUndefined()
    const wells = result.books.find((b) => b.title === 'The Time Machine')!
    expect(wells.clippings[0]!.location).toEqual({ start: 1234, end: 1236 })
  })
})

describe('parseClippings mit gemischter Datei', () => {
  it('liest deutsche und englische Einträge in einer Datei', () => {
    const result = parseClippings(fixture('mixed.txt'))
    expect(result.books.map((b) => b.title)).toEqual([
      'Moby Dick: or, the White Whale',
      'Pride and Prejudice',
    ])
    expect(result.books.every((b) => b.clippings.every((c) => c.addedAt))).toBe(true)
  })
})

describe('Robustheit', () => {
  it('überspringt kaputte Einträge und leere Dateien', () => {
    expect(parseClippings('').books).toEqual([])
    const result = parseClippings('Nur eine Zeile\n==========\n')
    expect(result.books).toEqual([])
    expect(result.skipped).toBe(1)
  })

  it('verarbeitet eine Datei ohne abschließenden Trenner', () => {
    const result = parseClippings(
      'Buch (Autor)\n- Ihre Markierung bei Position 1-2 | Hinzugefügt am Montag, 1. Januar 2024 10:00:00\n\nText',
    )
    expect(result.books[0]!.clippings[0]!.content).toBe('Text')
  })
})
