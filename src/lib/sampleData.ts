const SEP = '=========='

const entries: [string, string, string][] = [
  [
    'Faust (Goethe, Johann Wolfgang von)',
    '- Ihre Markierung auf Seite 12 | bei Position 120-122 | Hinzugefügt am Mittwoch, 6. November 2019 um 10:12:33 Uhr',
    'Da steh ich nun, ich armer Tor!\nUnd bin so klug als wie zuvor.',
  ],
  [
    'Faust (Goethe, Johann Wolfgang von)',
    '- Ihre Notiz auf Seite 12 | Position 122 | Hinzugefügt am Mittwoch, 6. November 2019 um 10:14:00 Uhr',
    'Der Anfang von Fausts Monolog.',
  ],
  [
    'Faust (Goethe, Johann Wolfgang von)',
    '- Ihre Markierung bei Position 480-481 | Hinzugefügt am Donnerstag, 7. November 2019 um 08:00:00 Uhr',
    'Zwei Seelen wohnen, ach! in meiner Brust.',
  ],
  [
    'Faust (Goethe, Johann Wolfgang von)',
    '- Ihr Lesezeichen auf Seite 40 | Position 700 | Hinzugefügt am Donnerstag, 7. November 2019 um 08:30:00 Uhr',
    '',
  ],
  [
    'Die Verwandlung (German Edition) (Kafka, Franz)',
    '- Ihre Markierung bei Position 5-6 | Hinzugefügt am Montag, 3. März 2025 09:15:00',
    'Als Gregor Samsa eines Morgens aus unruhigen Träumen erwachte, fand er sich in seinem Bett zu einem ungeheueren Ungeziefer verwandelt.',
  ],
  [
    'Moby Dick: or, the White Whale (Melville, Herman)',
    '- Ihre Markierung auf Seite 3 | bei Position 40-41 | Hinzugefügt am Samstag, 14. Mai 2016 14:03:23',
    'Call me Ishmael.',
  ],
  [
    'Moby Dick: or, the White Whale (Melville, Herman)',
    '- Ihre Markierung auf Seite 10 | bei Position 100-102 | Hinzugefügt am Freitag, 13. Mai 2016 21:01:00',
    'It is a way I have of driving off the spleen and regulating the circulation.',
  ],
  [
    'Pride and Prejudice (Austen, Jane)',
    '- Your Highlight on page 1 | Location 5-6 | Added on Sunday, February 2, 2020 10:00:00 PM',
    'It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.',
  ],
  [
    'Pride and Prejudice (Austen, Jane)',
    '- Your Note on page 1 | location 6 | Added on Sunday, February 2, 2020 10:01:00 PM',
    'Der berühmteste erste Satz der englischen Literatur.',
  ],
  [
    'Pride and Prejudice (Austen, Jane)',
    '- Your Highlight on page 20 | Location 300-302 | Added on Monday, February 3, 2020 12:05:00 AM',
    'I declare after all there is no enjoyment like reading!',
  ],
  [
    'The Time Machine.mobi (Wells, H. G.)',
    '- Your Highlight at location 1234-1236 | Added on Tuesday, 3 March 2020 09:30:00',
    'The Time Traveller (for so it will be convenient to speak of him) was expounding a recondite matter to us.',
  ],
]

/** Beispiel-Datei mit gemeinfreien Zitaten für „Beispieldaten ausprobieren“. */
export const SAMPLE_CLIPPINGS = entries
  .map(([title, meta, text]) => `${title}\n${meta}\n\n${text}\n${SEP}\n`)
  .join('')
