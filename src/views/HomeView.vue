<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import BookCover from '@/components/BookCover.vue'
import ClippingCard from '@/components/ClippingCard.vue'
import FileDrop from '@/components/FileDrop.vue'
import HighlightedText from '@/components/HighlightedText.vue'
import { useLibrary } from '@/composables/useLibrary'
import { usePreferences } from '@/composables/usePreferences'
import { formatDate, pluralize } from '@/lib/format'
import { pickRandomQuote, type RandomQuote } from '@/lib/quote'
import { bookMatches, queryTerms, searchClippings } from '@/lib/search'
import { SORT_LABELS, sortBooks, type SortKey } from '@/lib/sort'

const { books, result, fileName, persisted, isSample, importFile, loadSample, clear } = useLibrary()
const { prefs } = usePreferences()

const query = ref('')
const error = ref<string | null>(null)
const hitLimit = ref(30)

const terms = computed(() => queryTerms(query.value))
const totalClippings = computed(() => books.value.reduce((n, b) => n + b.clippings.length, 0))
const maxCount = computed(() => Math.max(1, ...books.value.map((b) => b.clippings.length)))

const sorted = computed(() => sortBooks(books.value, prefs.sort))
const matchingBooks = computed(() => sorted.value.filter((b) => bookMatches(b, terms.value)))
const hits = computed(() => searchClippings(sorted.value, terms.value))

watch(query, () => (hitLimit.value = 30))

const quote = shallowRef<RandomQuote | undefined>()
function newQuote() {
  quote.value = pickRandomQuote(books.value)
}
watch(books, newQuote, { immediate: true })

async function onFile(file: File) {
  error.value = null
  try {
    await importFile(file)
    if (!books.value.length) {
      error.value = 'In dieser Datei wurden keine Kindle-Einträge gefunden.'
    }
  } catch {
    error.value = 'Die Datei konnte nicht gelesen werden.'
  }
}
</script>

<template>
  <section v-if="!books.length" class="intro">
    <p class="lead">
      Lade deine <code>My Clippings.txt</code> vom Kindle, um deine Markierungen und Notizen nach
      Buch sortiert zu lesen. Alles bleibt in deinem Browser, nichts wird hochgeladen.
    </p>

    <ol class="steps">
      <li>Kindle per USB-Kabel mit dem Computer verbinden.</li>
      <li>
        Im Laufwerk „Kindle“ den Ordner <code>documents</code> öffnen und
        <code>My Clippings.txt</code> suchen.
      </li>
      <li>Die Datei hier ablegen oder auswählen.</li>
    </ol>

    <FileDrop @file="onFile" />
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <p class="sample">
      Noch keine Datei zur Hand?
      <button type="button" class="link-button" data-testid="load-sample" @click="loadSample">
        Beispieldaten ausprobieren
      </button>
    </p>

    <details class="mobile-tip">
      <summary>Am Handy oder Tablet</summary>
      <p>
        <strong>Android:</strong> Kindle per USB-C-Kabel (ggf. mit OTG-Adapter) anschließen, in der
        Dateien-App das Laufwerk „Kindle“ → <code>documents</code> öffnen und
        <code>My Clippings.txt</code> hier über „Datei auswählen“ laden.
      </p>
      <p>
        <strong>iPhone und iPad:</strong> Der Kindle lässt sich nicht direkt anschließen. Kopiere
        die Datei am Computer in einen Cloud-Ordner (z. B. iCloud Drive) und wähle sie hier aus.
      </p>
      <p>Die Datei wird danach im Browser gespeichert, du musst sie nicht jedes Mal neu laden.</p>
    </details>
  </section>

  <section v-else>
    <div class="toolbar">
      <p class="summary" data-testid="summary">
        {{ pluralize(books.length, 'Buch', 'Bücher') }} ·
        {{ pluralize(totalClippings, 'Eintrag', 'Einträge') }}
        <span v-if="fileName" class="file">aus {{ fileName }}</span>
        <span v-if="result?.skipped" class="file">({{ result.skipped }} nicht lesbar)</span>
      </p>
      <div class="actions">
        <FileDrop compact @file="onFile" />
        <button type="button" class="link-button" data-testid="clear" @click="clear">
          Daten löschen
        </button>
      </div>
    </div>
    <p v-if="!persisted && !isSample" class="hint">
      Die Datei ist zu groß, um sie im Browser zu speichern. Du musst sie beim nächsten Besuch
      erneut laden.
    </p>
    <p v-if="isSample" class="hint">
      Das sind Beispieldaten. Sie werden nicht gespeichert. Lade deine eigene Datei über „Andere
      Datei laden“.
    </p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <aside v-if="quote && !terms.length" class="quote" data-testid="random-quote">
      <p class="quote-label">Zum Erinnern</p>
      <blockquote>{{ quote.clipping.content }}</blockquote>
      <p class="quote-source">
        <RouterLink :to="{ name: 'book', params: { id: quote.book.id } }">
          {{ quote.book.displayTitle }}
        </RouterLink>
        <span v-if="quote.book.displayAuthor"> · {{ quote.book.displayAuthor }}</span>
      </p>
      <button type="button" class="link-button" data-testid="new-quote" @click="newQuote">
        Anderes Zitat
      </button>
    </aside>

    <div class="controls">
      <input
        v-model="query"
        class="search"
        type="search"
        placeholder="Markierungen und Bücher durchsuchen"
        aria-label="Suchen"
        data-testid="search"
      />
      <label class="sort">
        <span>Sortieren</span>
        <select v-model="prefs.sort" data-testid="sort">
          <option v-for="(label, key) in SORT_LABELS" :key="key" :value="key as SortKey">
            {{ label }}
          </option>
        </select>
      </label>
    </div>

    <h2 v-if="terms.length" class="section-title">
      Bücher <span class="count">({{ matchingBooks.length }})</span>
    </h2>
    <ul class="books" data-testid="book-list">
      <li v-for="book in matchingBooks" :key="book.id">
        <RouterLink :to="{ name: 'book', params: { id: book.id } }" class="book">
          <BookCover :title="book.displayTitle" />
          <span class="info">
            <span class="title"><HighlightedText :text="book.displayTitle" :terms="terms" /></span>
            <span v-if="book.displayAuthor" class="author">
              <HighlightedText :text="book.displayAuthor" :terms="terms" />
            </span>
            <span class="meta">
              {{ pluralize(book.clippings.length, 'Eintrag', 'Einträge') }}
              <template v-if="book.lastAddedAt">
                · zuletzt {{ formatDate(book.lastAddedAt) }}
              </template>
            </span>
            <span class="bar" aria-hidden="true">
              <span :style="{ width: `${(book.clippings.length / maxCount) * 100}%` }" />
            </span>
          </span>
        </RouterLink>
      </li>
    </ul>
    <p v-if="!matchingBooks.length" class="hint">Kein Buch gefunden.</p>

    <template v-if="terms.length">
      <h2 class="section-title" data-testid="hits-title">
        Treffer in Markierungen <span class="count">({{ hits.length }})</span>
      </h2>
      <ClippingCard
        v-for="hit in hits.slice(0, hitLimit)"
        :key="`${hit.book.id}-${hit.clipping.index}`"
        :clipping="hit.clipping"
        :book="hit.book"
        :terms="terms"
        :query="query.trim()"
        show-book
      />
      <button
        v-if="hits.length > hitLimit"
        type="button"
        class="more"
        data-testid="more-hits"
        @click="hitLimit += 30"
      >
        Weitere {{ Math.min(30, hits.length - hitLimit) }} Treffer anzeigen
      </button>
      <p v-if="!hits.length" class="hint">Keine passenden Markierungen.</p>
    </template>
  </section>
</template>

<style scoped>
.intro {
  display: grid;
  gap: 1.5rem;
}

.lead {
  margin: 0;
  font-size: 1.05rem;
}

.steps {
  margin: 0;
  padding-left: 1.4rem;
  color: var(--muted);
}

.sample {
  margin: 0;
  color: var(--muted);
}

.mobile-tip {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.6rem 1rem;
}

.mobile-tip summary {
  cursor: pointer;
  font-weight: 600;
}

.mobile-tip p {
  margin: 0.6rem 0 0;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.summary {
  margin: 0;
  font-weight: 600;
}

.file {
  font-weight: normal;
  color: var(--muted);
  margin-left: 0.4rem;
}

.actions {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.link-button {
  background: none;
  border: none;
  padding: 0.4rem 0;
  color: var(--muted);
  cursor: pointer;
  font: inherit;
  font-size: 0.9rem;
  text-decoration: underline;
}

.quote {
  margin: 1.25rem 0 0;
  padding: 1.1rem 1.25rem;
  border-radius: 12px;
  background: color-mix(in srgb, var(--accent) 8%, transparent);
}

.quote-label {
  margin: 0 0 0.4rem;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--accent);
}

.quote blockquote {
  margin: 0;
  font-family: Georgia, 'Iowan Old Style', 'Times New Roman', serif;
  font-size: 1.25rem;
  line-height: 1.55;
  white-space: pre-line;
}

.quote-source {
  margin: 0.6rem 0 0;
  color: var(--muted);
  font-size: 0.9rem;
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin: 1.25rem 0 0.5rem;
}

.search {
  flex: 1 1 16rem;
  padding: 0.6rem 0.9rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font-family: inherit;
}

.sort {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--muted);
  font-size: 0.9rem;
}

.sort select {
  padding: 0.55rem 0.6rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  color: var(--text);
  font-family: inherit;
}

.section-title {
  margin: 1.5rem 0 0.25rem;
  font-size: 1rem;
}

.count {
  color: var(--muted);
  font-weight: normal;
}

.books {
  list-style: none;
  margin: 0;
  padding: 0;
}

.book {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.8rem 0.5rem;
  border-bottom: 1px solid var(--border);
  color: inherit;
  text-decoration: none;
}

.book:hover {
  background: color-mix(in srgb, var(--accent) 5%, transparent);
}

.info {
  display: grid;
  gap: 0.1rem;
  min-width: 0;
  flex: 1;
}

.title {
  font-family: Georgia, 'Iowan Old Style', 'Times New Roman', serif;
  font-size: 1.1rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.author,
.meta,
.hint {
  color: var(--muted);
  font-size: 0.9rem;
}

.bar {
  display: block;
  height: 3px;
  margin-top: 0.3rem;
  border-radius: 2px;
  background: var(--border);
  overflow: hidden;
}

.bar > span {
  display: block;
  height: 100%;
  background: var(--accent);
}

.more {
  margin: 1rem 0;
  padding: 0.6rem 1.2rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.error {
  color: #c0392b;
}
</style>
