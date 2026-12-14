import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// Content-Security-Policy für den Produktions-Build (GitHub Pages erlaubt keine eigenen Header).
// Nur die optionale Buchcover-Funktion braucht externe Ziele: Suche bei openlibrary.org, Bilder von
// covers.openlibrary.org, das auf archive.org-Server weiterleitet. Im Dev-Server entfällt die Policy,
// weil Vite und die DevTools Inline-Skripte einfügen.
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://covers.openlibrary.org https://*.archive.org",
  "connect-src 'self' https://openlibrary.org",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

const cspPlugin: Plugin = {
  name: 'kindle-clippings:csp',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html) =>
      html.replace(
        '<meta charset="UTF-8">',
        `<meta charset="UTF-8">\n    <meta http-equiv="Content-Security-Policy" content="${CSP}">`,
      ),
  },
}

// https://vite.dev/config/
export default defineConfig({
  // Relativer Base-Pfad, damit der Build unter https://<user>.github.io/kindleClippings/ läuft.
  base: './',
  plugins: [vue(), vueDevTools(), cspPlugin],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
