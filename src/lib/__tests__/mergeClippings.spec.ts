import { describe, expect, it } from 'vitest'
import { mergeClippingTexts } from '../mergeClippings'
import { parseClippings } from '../parseClippings'

const entry = (title: string, pos: string, text: string, day = 1) =>
  `${title}\n- Ihre Markierung bei Position ${pos} | Hinzugefügt am Montag, ${day}. Januar 2024 10:00:00\n\n${text}\n==========\n`

const A = entry('Faust (Goethe)', '1-2', 'Habe nun, ach!')
const B = entry('Faust (Goethe)', '10-12', 'Da steh ich nun')
const C = entry('Moby Dick (Melville, Herman)', '5-6', 'Call me Ishmael.', 2)

describe('mergeClippingTexts', () => {
  it('hängt nur Einträge an, die noch nicht vorhanden sind', () => {
    const { text, added } = mergeClippingTexts(A + B, A + B + C)
    expect(added).toBe(1)
    const result = parseClippings(text)
    expect(result.entryCount).toBe(3)
    expect(result.books.map((b) => b.displayTitle)).toEqual(['Faust', 'Moby Dick'])
  })

  it('behält alte Einträge, die in der neuen Datei fehlen', () => {
    // Z. B. nach einem Zurücksetzen des Kindle beginnt die Datei von vorn.
    const { text, added } = mergeClippingTexts(A + B, C)
    expect(added).toBe(1)
    expect(parseClippings(text).entryCount).toBe(3)
  })

  it('erkennt gleiche Einträge trotz CRLF, BOM und Leerzeichen am Zeilenende', () => {
    const windows = '﻿' + (A + B).replace(/\n/g, '  \r\n')
    const { added } = mergeClippingTexts(A + B, windows)
    expect(added).toBe(0)
  })

  it('nimmt doppelte Einträge innerhalb der neuen Datei nur einmal', () => {
    expect(mergeClippingTexts(A, C + C).added).toBe(1)
  })

  it('funktioniert mit leerer Bibliothek', () => {
    const { text, added } = mergeClippingTexts('', A + C)
    expect(added).toBe(2)
    expect(parseClippings(text).books).toHaveLength(2)
  })

  it('lässt den Parser erweiterte Markierungen zusammenfassen', () => {
    const longer = entry('Faust (Goethe)', '1-3', 'Habe nun, ach! Philosophie', 3)
    const { text, added } = mergeClippingTexts(A, longer)
    expect(added).toBe(1)
    const [faust] = parseClippings(text).books
    expect(faust!.clippings).toHaveLength(1)
    expect(faust!.clippings[0]!.content).toBe('Habe nun, ach! Philosophie')
  })
})
