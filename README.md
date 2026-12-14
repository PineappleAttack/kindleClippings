# Kindle Clippings

Liest die `My Clippings.txt` eines Kindle ein und zeigt die Markierungen, Notizen und Lesezeichen nach Buch sortiert an. Die Datei wird nur im Browser verarbeitet und nicht hochgeladen.

Gebaut mit Vue 3, Vite und TypeScript, veröffentlicht über GitHub Pages.

## Entwicklung

```sh
npm install
npm run dev        # Entwicklungsserver
npm run test:unit  # Unit-Tests (Vitest)
npm run build      # Typprüfung und Produktions-Build nach dist/
npm run lint       # oxlint + ESLint
```

## Veröffentlichung

Jeder Push auf `master` baut die App und veröffentlicht sie über GitHub Pages (`.github/workflows/deploy.yml`). Einmalig im Repository unter *Settings → Pages* als Quelle **GitHub Actions** auswählen. Danach läuft die Seite unter `https://<benutzer>.github.io/kindleClippings/`.
