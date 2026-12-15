import 'fake-indexeddb/auto'
import { setLocale } from '@/i18n'

// Die bestehenden Tests prüfen deutsche Texte, unabhängig von der Sprache der Testumgebung.
setLocale('de', false)
