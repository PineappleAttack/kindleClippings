# Kindle Clippings

Deine Kindle-Markierungen übersichtlich nach Buch sortiert: Die `My Clippings.txt` einfach in den Browser ziehen, durchsuchen und als Markdown exportieren. Alles läuft lokal im Browser, nichts wird hochgeladen.

**[➜ Direkt ausprobieren](https://pineappleattack.github.io/kindleClippings/)** (mit Beispieldaten, ohne eigene Datei)

![Bibliothek mit Beispieldaten: Zufallszitat, Suche und Bücher als Karten](docs/screenshots/bibliothek.png)

<table>
  <tr>
    <td width="33%"><img src="docs/screenshots/buch.png" alt="Buchansicht mit Markierungen, Notiz und Gliederung nach Monat"></td>
    <td width="33%"><img src="docs/screenshots/suche.png" alt="Volltextsuche mit hervorgehobenen Treffern"></td>
    <td width="33%"><img src="docs/screenshots/dunkel.png" alt="Bibliothek im dunklen Design"></td>
  </tr>
  <tr>
    <td align="center">Buchansicht mit Export</td>
    <td align="center">Volltextsuche</td>
    <td align="center">Dunkles Design</td>
  </tr>
</table>

Funktionen: Volltextsuche über alle Markierungen, Sortierung der Bücher, zufälliges Zitat, Kopieren und Markdown-Export, Hell/Dunkel und Schriftgröße, Beispieldaten zum Ausprobieren, Oberfläche auf Deutsch und Englisch (Standard nach Browsersprache, umschaltbar), optional Buchcover und Details von Open Library.

Liest die `My Clippings.txt` eines Kindle ein und zeigt die Markierungen, Notizen und Lesezeichen nach Buch sortiert an. Die Datei wird nur im Browser verarbeitet und nicht hochgeladen.

Gebaut mit Vue 3, Vite und TypeScript, veröffentlicht über GitHub Pages.

## Speicherung und Zusammenführen

Die geladene Datei wird in IndexedDB gespeichert (nicht mehr in `localStorage`, dessen Grenze von etwa 5 MB große Sammlungen nicht fasste). Eine früher in `localStorage` gespeicherte Datei wird beim ersten Laden automatisch übernommen und dort danach gelöscht. „Daten löschen“ entfernt beides.

Ist schon eine Bibliothek geladen, gibt es zwei Wege für eine neue Datei: „Neue Einträge hinzufügen“ führt sie mit der Bibliothek zusammen (wörtlich gleiche Einträge zählen nur einmal, Einträge, die in der neuen Datei fehlen, bleiben erhalten), „Andere Datei laden“ ersetzt die Bibliothek. Erweiterte oder gekürzte Markierungen fasst wie bisher der Parser zusammen.

## Sprache

Die Oberfläche gibt es auf Deutsch und Englisch. Beim ersten Besuch gilt die Browsersprache (Deutsch bei „de“, sonst Englisch), die Auswahl über den Sprachknopf oben rechts wird im Browser gespeichert. Die Texte stehen in `src/i18n/de.ts` und `src/i18n/en.ts`; ein Unit-Test stellt sicher, dass beide dieselben Schlüssel und Platzhalter haben. Die Playwright-Tests laufen mit deutscher Browsersprache.

## Buchcover (optional)

Standardmäßig aus. Wer die Option „Buchcover von Open Library laden“ aktiviert, sendet Titel und Autor der Bücher an `openlibrary.org` (Suche) und lädt Bilder von `covers.openlibrary.org`. Ohne Schalter gibt es keine externen Anfragen. Ergebnisse (auch „nicht gefunden“) werden in `localStorage` zwischengespeichert (Treffer 90 Tage, Fehlschläge 14 Tage, höchstens 300 Einträge) und lassen sich löschen. Bei Fehlern oder Offline-Betrieb bleiben die Platzhalter-Cover, es wird kurz pausiert und bei Rückkehr der Verbindung erneut versucht. Der Produktions-Build setzt per `<meta>` eine Content-Security-Policy (siehe `vite.config.ts`), die nur diese beiden Hosts sowie `*.archive.org` (Weiterleitung der Cover-Bilder) zusätzlich erlaubt.

## Entwicklung

```sh
npm install
npm run dev        # Entwicklungsserver
npm run test:unit  # Unit-Tests (Vitest)
npm run test:e2e   # Browser-Tests (Playwright, baut die App und startet einen Preview-Server)
npm run build      # Typprüfung und Produktions-Build nach dist/
npm run lint       # oxlint + ESLint
```

Beim ersten Mal braucht Playwright einen Browser: `npx playwright install chromium`. Mit `PW_CHROMIUM_PATH=/pfad/zu/chromium` lässt sich ein vorhandener Browser nutzen.

## Veröffentlichung

Jeder Push auf `master` baut die App und veröffentlicht sie über GitHub Pages (`.github/workflows/deploy.yml`). Einmalig im Repository unter *Settings → Pages* als Quelle **GitHub Actions** auswählen. Danach läuft die Seite unter `https://<benutzer>.github.io/kindleClippings/`.
