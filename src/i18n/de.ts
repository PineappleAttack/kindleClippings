import type { Message } from './index'

export const de = {
  'app.title': 'Kindle Clippings',

  'prefs.group': 'Darstellung',
  'prefs.theme.system': 'Automatisch',
  'prefs.theme.light': 'Hell',
  'prefs.theme.dark': 'Dunkel',
  'prefs.theme.title': 'Design wechseln (aktuell: {theme})',
  'prefs.font.smaller': 'Schrift verkleinern',
  'prefs.font.larger': 'Schrift vergrößern',
  'prefs.language.title': 'Sprache wechseln (aktuell: Deutsch)',
  'prefs.language.label': 'Sprache',

  'home.lead':
    'Lade deine <code>My Clippings.txt</code> vom Kindle, um deine Markierungen und Notizen nach Buch sortiert zu lesen. Alles bleibt in deinem Browser, nichts wird hochgeladen.',
  'home.step1': 'Kindle per USB-Kabel mit dem Computer verbinden.',
  'home.step2':
    'Im Laufwerk „Kindle“ den Ordner <code>documents</code> öffnen und <code>My Clippings.txt</code> suchen.',
  'home.step3': 'Die Datei hier ablegen oder auswählen.',
  'home.noFileYet': 'Noch keine Datei zur Hand?',
  'home.trySample': 'Beispieldaten ausprobieren',
  'home.mobile.title': 'Am Handy oder Tablet',
  'home.mobile.android':
    '<strong>Android:</strong> Kindle per USB-C-Kabel (ggf. mit OTG-Adapter) anschließen, in der Dateien-App das Laufwerk „Kindle“ → <code>documents</code> öffnen und <code>My Clippings.txt</code> hier über „Datei auswählen“ laden.',
  'home.mobile.ios':
    '<strong>iPhone und iPad:</strong> Der Kindle lässt sich nicht direkt anschließen. Kopiere die Datei am Computer in einen Cloud-Ordner (z. B. iCloud Drive) und wähle sie hier aus.',
  'home.mobile.stored':
    'Die Datei wird danach im Browser gespeichert, du musst sie nicht jedes Mal neu laden.',
  'home.error.empty': 'In dieser Datei wurden keine Kindle-Einträge gefunden.',
  'home.error.read': 'Die Datei konnte nicht gelesen werden.',
  'home.error.emptyFile': 'Die Datei ist leer.',
  'home.error.tooLarge': 'Die Datei ist zu groß (mehr als 50 MB).',
  'home.error.notText': 'Das ist keine Textdatei.',
  'home.error.tip':
    'Tipp: Gesucht ist die Datei „My Clippings.txt“ im Ordner „documents“ deines Kindle. Sie entsteht erst, wenn du auf dem Gerät etwas markiert hast.',
  'import.label': 'Fortschritt beim Laden',
  'import.reading': 'Datei wird gelesen … {n} %',
  'import.parsing': 'Einträge werden ausgewertet …',
  'home.search.status': 'Gefunden: {books}, {hits}',
  'home.search.none': 'Keine Treffer für „{query}“',
  'home.search.noneTip':
    'Tipp: Prüfe die Schreibweise oder nimm weniger oder kürzere Wörter. Es müssen alle Suchbegriffe vorkommen.',
  'home.search.reset': 'Suche zurücksetzen',
  'home.summary.fromFile': 'aus {name}',
  'home.summary.sample': 'Beispieldaten',
  'home.summary.skipped': '({n} nicht lesbar)',
  'home.clear': 'Daten löschen',
  'home.hint.tooBig':
    'Die Datei ist zu groß, um sie im Browser zu speichern. Du musst sie beim nächsten Besuch erneut laden.',
  'home.hint.sample':
    'Das sind Beispieldaten. Sie werden nicht gespeichert. Lade deine eigene Datei über „Andere Datei laden“.',
  'home.quote.label': 'Zum Erinnern',
  'home.quote.another': 'Anderes Zitat',
  'home.search.placeholder': 'Markierungen und Bücher durchsuchen',
  'home.search.label': 'Suchen',
  'home.sort': 'Sortieren',
  'home.books': 'Bücher',
  'home.view.label': 'Ansicht der Bücher',
  'home.view.cards': 'Karten',
  'home.view.list': 'Liste',
  'home.groupByAuthor': 'Nach Autor gruppieren',
  'home.expandAll': 'Alle aufklappen',
  'home.collapseAll': 'Alle zuklappen',
  'home.lastAdded': '· zuletzt {date}',
  'home.noBook': 'Kein Buch gefunden.',
  'home.hits': 'Treffer in Markierungen',
  'home.moreHits': 'Weitere {n} Treffer anzeigen',
  'home.noHits': 'Keine passenden Markierungen.',

  'covers.toggle': 'Buchcover von Open Library laden',
  'covers.privacy':
    'Wenn aktiviert, werden Titel und Autor deiner Bücher an openlibrary.org gesendet, um Cover und Infos zu finden. Die Ergebnisse werden in deinem Browser zwischengespeichert. Standardmäßig ist das aus.',
  'covers.clearCache': 'Zwischenspeicher leeren',
  'covers.offline': 'Du bist offline. Cover werden geladen, sobald du wieder online bist.',
  'covers.error': 'Open Library ist gerade nicht erreichbar. Es werden Platzhalter angezeigt.',
  'covers.coverAlt': 'Cover von {title}',
  'covers.details': 'Buchdetails',
  'covers.year': 'Erstveröffentlichung',
  'covers.pages': 'Seiten',
  'covers.subjects': 'Themen',
  'covers.source': 'Quelle: Open Library',

  'drop.title': 'My Clippings.txt hier ablegen',
  'drop.or': 'oder klicken, um die Datei auszuwählen',
  'drop.hint':
    'Du findest sie auf dem Kindle im Ordner <code>documents</code>. Die Datei bleibt in deinem Browser.',
  'drop.another': 'Andere Datei laden',
  'drop.anotherTitle': 'Bibliothek durch eine andere Datei ersetzen',
  'drop.merge': 'Neue Einträge hinzufügen',
  'drop.mergeTitle':
    'Eine neuere My Clippings.txt mit der Bibliothek zusammenführen. Schon vorhandene Einträge werden übersprungen.',
  'home.restoring': 'Gespeicherte Bibliothek wird geladen …',
  'home.merge.added': [
    '{n} neuer Eintrag hinzugefügt.',
    '{n} neue Einträge hinzugefügt.',
  ] as Message,
  'home.merge.none': 'Keine neuen Einträge: Alles aus dieser Datei ist schon in der Bibliothek.',

  'book.back': '← Alle Bücher',
  'book.copyMarkdown': 'Als Markdown kopieren',
  'book.downloadMarkdown': 'Als .md herunterladen',
  'book.filter.label': 'Einträge filtern',
  'book.filter.all': 'Alle',
  'book.group.label': 'Einträge gliedern',
  'book.group.title': 'Gliedern',
  'book.group.month': 'Nach Monat',
  'book.group.position': 'Nach Position',
  'book.group.none': 'Keine',
  'book.pager.label': 'Weitere Bücher',
  'book.prev': '← Vorheriges Buch',
  'book.next': 'Nächstes Buch →',
  'book.missing': 'Dieses Buch ist nicht geladen.',
  'book.print': 'Drucken',
  'book.loadFile': 'Clippings-Datei laden',
  'book.fallbackName': 'Buch',

  'copy.copy': 'Kopieren',
  'copy.done': 'Kopiert ✓',

  'type.highlight': 'Markierung',
  'type.note': 'Notiz',
  'type.bookmark': 'Lesezeichen',
  'type.unknown': 'Eintrag',

  'sort.title': 'Titel',
  'sort.author': 'Autor',
  'sort.count': 'Anzahl Einträge',
  'sort.recent': 'Zuletzt hinzugefügt',

  'group.noAuthor': 'Autor unbekannt',
  'group.noDate': 'Ohne Datum',
  'group.noPosition': 'Ohne Position',
  'group.position': 'Position {from}–{to}',

  'position.page': 'Seite {page}',
  'position.location': 'Position {location}',

  'count.books': ['{n} Buch', '{n} Bücher'] as Message,
  'count.clippings': ['{n} Eintrag', '{n} Einträge'] as Message,

  'export.note': 'Notiz:',
} satisfies Record<string, Message>

export type MessageKey = keyof typeof de
