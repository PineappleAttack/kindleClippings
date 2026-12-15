import type { Message } from './index'
import type { MessageKey } from './de'

export const en: Record<MessageKey, Message> = {
  'app.title': 'Kindle Clippings',

  'prefs.group': 'Appearance',
  'prefs.theme.system': 'Automatic',
  'prefs.theme.light': 'Light',
  'prefs.theme.dark': 'Dark',
  'prefs.theme.title': 'Change theme (current: {theme})',
  'prefs.font.smaller': 'Decrease font size',
  'prefs.font.larger': 'Increase font size',
  'prefs.language.title': 'Change language (current: English)',
  'prefs.language.label': 'Language',

  'home.lead':
    'Load your <code>My Clippings.txt</code> from your Kindle to read your highlights and notes sorted by book. Everything stays in your browser, nothing is uploaded.',
  'home.step1': 'Connect your Kindle to your computer with a USB cable.',
  'home.step2':
    'Open the <code>documents</code> folder on the “Kindle” drive and look for <code>My Clippings.txt</code>.',
  'home.step3': 'Drop the file here or select it.',
  'home.noFileYet': 'No file at hand?',
  'home.trySample': 'Try the sample data',
  'home.mobile.title': 'On a phone or tablet',
  'home.mobile.android':
    '<strong>Android:</strong> Connect the Kindle with a USB-C cable (with an OTG adapter if needed), open the “Kindle” drive → <code>documents</code> in the Files app and load <code>My Clippings.txt</code> here via “Select file”.',
  'home.mobile.ios':
    '<strong>iPhone and iPad:</strong> The Kindle cannot be connected directly. Copy the file to a cloud folder on your computer (e.g. iCloud Drive) and select it here.',
  'home.mobile.stored':
    'The file is then stored in your browser, so you do not have to load it again every time.',
  'home.error.empty': 'No Kindle entries were found in this file.',
  'home.error.read': 'The file could not be read.',
  'home.error.emptyFile': 'The file is empty.',
  'home.error.tooLarge': 'The file is too large (more than 50 MB).',
  'home.error.notText': 'This is not a text file.',
  'home.error.tip':
    'Tip: You are looking for the file “My Clippings.txt” in the “documents” folder of your Kindle. It only exists once you have highlighted something on the device.',
  'import.label': 'Loading progress',
  'import.reading': 'Reading file … {n}%',
  'import.parsing': 'Processing entries …',
  'home.search.status': 'Found: {books}, {hits}',
  'home.search.none': 'No matches for “{query}”',
  'home.search.noneTip':
    'Tip: Check the spelling or use fewer or shorter words. All search terms must appear.',
  'home.search.reset': 'Clear search',
  'home.summary.fromFile': 'from {name}',
  'home.summary.sample': 'sample data',
  'home.summary.skipped': '({n} unreadable)',
  'home.clear': 'Delete data',
  'home.hint.tooBig':
    'The file is too large to be stored in the browser. You will have to load it again on your next visit.',
  'home.hint.sample':
    'This is sample data. It is not saved. Load your own file via “Load another file”.',
  'home.quote.label': 'Worth remembering',
  'home.quote.another': 'Another quote',
  'home.search.placeholder': 'Search highlights and books',
  'home.search.label': 'Search',
  'home.sort': 'Sort by',
  'home.books': 'Books',
  'home.view.label': 'Book view',
  'home.view.cards': 'Cards',
  'home.view.list': 'List',
  'home.groupByAuthor': 'Group by author',
  'home.expandAll': 'Expand all',
  'home.collapseAll': 'Collapse all',
  'home.lastAdded': '· last {date}',
  'home.noBook': 'No book found.',
  'home.hits': 'Matches in highlights',
  'home.moreHits': 'Show {n} more matches',
  'home.noHits': 'No matching highlights.',

  'covers.toggle': 'Load book covers from Open Library',
  'covers.privacy':
    'When enabled, the title and author of your books are sent to openlibrary.org to find covers and details. Results are cached in your browser. This is off by default.',
  'covers.clearCache': 'Clear cache',
  'covers.offline': 'You are offline. Covers will load once you are back online.',
  'covers.error': 'Open Library is currently unreachable. Placeholders are shown instead.',
  'covers.coverAlt': 'Cover of {title}',
  'covers.details': 'Book details',
  'covers.year': 'First published',
  'covers.pages': 'Pages',
  'covers.subjects': 'Subjects',
  'covers.source': 'Source: Open Library',

  'drop.title': 'Drop My Clippings.txt here',
  'drop.or': 'or click to select the file',
  'drop.hint':
    'You can find it on the Kindle in the <code>documents</code> folder. The file stays in your browser.',
  'drop.another': 'Load another file',
  'drop.anotherTitle': 'Replace the library with another file',
  'drop.merge': 'Add new entries',
  'drop.mergeTitle':
    'Merge a newer My Clippings.txt into the library. Entries that are already there are skipped.',
  'home.restoring': 'Loading saved library …',
  'home.merge.added': ['{n} new entry added.', '{n} new entries added.'],
  'home.merge.none': 'No new entries: everything in this file is already in the library.',

  'book.back': '← All books',
  'book.copyMarkdown': 'Copy as Markdown',
  'book.downloadMarkdown': 'Download as .md',
  'book.filter.label': 'Filter entries',
  'book.filter.all': 'All',
  'book.group.label': 'Group entries',
  'book.group.title': 'Group by',
  'book.group.month': 'By month',
  'book.group.position': 'By position',
  'book.group.none': 'None',
  'book.pager.label': 'More books',
  'book.prev': '← Previous book',
  'book.next': 'Next book →',
  'book.missing': 'This book is not loaded.',
  'book.print': 'Print',
  'book.loadFile': 'Load clippings file',
  'book.fallbackName': 'Book',

  'copy.copy': 'Copy',
  'copy.done': 'Copied ✓',

  'type.highlight': 'Highlight',
  'type.note': 'Note',
  'type.bookmark': 'Bookmark',
  'type.unknown': 'Entry',

  'sort.title': 'Title',
  'sort.author': 'Author',
  'sort.count': 'Number of entries',
  'sort.recent': 'Recently added',

  'group.noAuthor': 'Unknown author',
  'group.noDate': 'No date',
  'group.noPosition': 'No location',
  'group.position': 'Location {from}–{to}',

  'position.page': 'Page {page}',
  'position.location': 'Location {location}',

  'count.books': ['{n} book', '{n} books'],
  'count.clippings': ['{n} entry', '{n} entries'],

  'export.note': 'Note:',
}
