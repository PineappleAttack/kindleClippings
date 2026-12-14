import { describe, it, expect } from 'vitest'
import { parseClippings } from '../parseClippings'
import { SAMPLE_CLIPPINGS } from '../sampleData'
import { cleanAuthor, cleanTitle, hueFor, initials } from '../display'
import { sortBooks } from '../sort'
import { bookMatches, highlightParts, queryTerms, searchClippings } from '../search'
import { bookToMarkdown, clippingToText, markdownFileName } from '../export'
import { pickRandomQuote } from '../quote'

const { books } = parseClippings(SAMPLE_CLIPPINGS)
const book = (title: string) => books.find((b) => b.displayTitle === title)!

describe('Beispieldaten', () => {
  it('werden vollständig gelesen', () => {
    const result = parseClippings(SAMPLE_CLIPPINGS)
    expect(result.skipped).toBe(0)
    expect(result.books).toHaveLength(5)
  })
})

describe('cleanTitle und cleanAuthor', () => {
  it.each([
    ['Deep Work.mobi', 'Deep Work'],
    ['Das Washington-Dekret: Thriller (German Edition)', 'Das Washington-Dekret: Thriller'],
    ['Book (Kindle Edition)', 'Book'],
    ['Dune (Dune Chronicles, Book 1)', 'Dune (Dune Chronicles, Book 1)'],
    ['Titel (Deutsche Ausgabe).azw3', 'Titel'],
    ['(German Edition)', '(German Edition)'],
  ])('%s -> %s', (input, expected) => {
    expect(cleanTitle(input)).toBe(expected)
  })

  it('dreht "Nachname, Vorname" um und lässt Sonderfälle in Ruhe', () => {
    expect(cleanAuthor('Martin, George R.R.')).toBe('George R.R. Martin')
    expect(cleanAuthor('Robert Galbraith;J. K. Rowling')).toBe('Robert Galbraith;J. K. Rowling')
    expect(cleanAuthor(undefined)).toBeUndefined()
  })

  it('liefert Initialen und stabile Farben', () => {
    expect(initials('Moby Dick: or, the White Whale')).toBe('MD')
    expect(initials('Faust')).toBe('F')
    expect(hueFor('Faust')).toBe(hueFor('Faust'))
    expect(hueFor('Faust')).toBeGreaterThanOrEqual(0)
    expect(hueFor('Faust')).toBeLessThan(360)
  })
})

describe('Anzeige der Beispielbücher', () => {
  it('bereinigt Titel und Autoren', () => {
    expect(book('Die Verwandlung').displayAuthor).toBe('Franz Kafka')
    expect(book('The Time Machine').title).toBe('The Time Machine.mobi')
  })
})

describe('sortBooks', () => {
  const titles = (key: Parameters<typeof sortBooks>[1]) =>
    sortBooks(books, key).map((b) => b.displayTitle)

  it('sortiert nach Titel', () => {
    expect(titles('title')).toEqual([
      'Die Verwandlung',
      'Faust',
      'Moby Dick: or, the White Whale',
      'Pride and Prejudice',
      'The Time Machine',
    ])
  })

  it('sortiert nach Autor-Nachname', () => {
    expect(titles('author')).toEqual([
      'Pride and Prejudice', // Austen
      'Faust', // Goethe
      'Die Verwandlung', // Kafka
      'Moby Dick: or, the White Whale', // Melville
      'The Time Machine', // Wells
    ])
  })

  it('sortiert nach Anzahl absteigend', () => {
    expect(titles('count').slice(0, 3)).toEqual([
      'Faust',
      'Moby Dick: or, the White Whale', // gleich viele wie Pride and Prejudice, dann nach Titel
      'Pride and Prejudice',
    ])
  })

  it('sortiert nach zuletzt hinzugefügt', () => {
    expect(titles('recent')[0]).toBe('Die Verwandlung')
  })

  it('verändert die Eingabe nicht', () => {
    const before = books.map((b) => b.id)
    sortBooks(books, 'count')
    expect(books.map((b) => b.id)).toEqual(before)
  })
})

describe('Suche', () => {
  it('zerlegt Begriffe und findet Bücher', () => {
    expect(queryTerms('  Moby   Dick ')).toEqual(['moby', 'dick'])
    expect(bookMatches(book('Faust'), queryTerms('goethe'))).toBe(true)
    expect(bookMatches(book('Faust'), queryTerms('kafka'))).toBe(false)
    expect(bookMatches(book('Faust'), [])).toBe(true)
  })

  it('findet Markierungen über alle Bücher, Groß-/Kleinschreibung egal', () => {
    const hits = searchClippings(books, queryTerms('ISHMAEL'))
    expect(hits).toHaveLength(1)
    expect(hits[0]!.book.displayTitle).toBe('Moby Dick: or, the White Whale')
  })

  it('verlangt alle Begriffe und durchsucht auch Notizen', () => {
    expect(searchClippings(books, queryTerms('single wife'))).toHaveLength(1)
    expect(searchClippings(books, queryTerms('single ishmael'))).toHaveLength(0)
    expect(searchClippings(books, queryTerms('berühmteste'))).toHaveLength(1)
    expect(searchClippings(books, [])).toEqual([])
  })

  it('markiert Treffer im Text', () => {
    expect(highlightParts('Call me Ishmael.', ['ishmael'])).toEqual([
      { text: 'Call me ', match: false },
      { text: 'Ishmael', match: true },
      { text: '.', match: false },
    ])
    expect(highlightParts('a.b', ['.'])).toEqual([
      { text: 'a', match: false },
      { text: '.', match: true },
      { text: 'b', match: false },
    ])
    expect(highlightParts('nichts', [])).toEqual([{ text: 'nichts', match: false }])
  })
})

describe('Export', () => {
  it('formatiert ein Zitat mit Quelle zum Kopieren', () => {
    const faust = book('Faust')
    const text = clippingToText(faust, faust.clippings[0]!)
    expect(text).toContain('„Da steh ich nun, ich armer Tor!')
    expect(text).toContain('Notiz: Der Anfang von Fausts Monolog.')
    expect(text).toContain('— Faust – Johann Wolfgang von Goethe (Seite 12 · Position 120–122)')
  })

  it('exportiert ein Buch als Markdown', () => {
    const md = bookToMarkdown(book('Faust'))
    expect(md.startsWith('# Faust\n\n*Johann Wolfgang von Goethe*\n')).toBe(true)
    expect(md).toContain('> Da steh ich nun, ich armer Tor!\n> Und bin so klug als wie zuvor.')
    expect(md).toContain('**Notiz:** Der Anfang von Fausts Monolog.')
    expect(md).toContain('**Lesezeichen**')
  })

  it('erzeugt einen sicheren Dateinamen', () => {
    expect(markdownFileName(book('Moby Dick: or, the White Whale'))).toBe(
      'Moby Dick or, the White Whale.md',
    )
  })
})

describe('pickRandomQuote', () => {
  it('wählt nur lesbare Markierungen', () => {
    for (let i = 0; i < 20; i++) {
      const q = pickRandomQuote(books, () => i / 20)!
      expect(q.clipping.type).toBe('highlight')
      expect(q.clipping.content.length).toBeGreaterThanOrEqual(20)
    }
  })

  it('liefert deterministisch das erste und letzte Element', () => {
    const first = pickRandomQuote(books, () => 0)!
    const last = pickRandomQuote(books, () => 0.999999)!
    expect(first.clipping.content).not.toBe(last.clipping.content)
  })

  it('gibt undefined ohne passende Markierung zurück', () => {
    expect(pickRandomQuote([])).toBeUndefined()
  })
})
