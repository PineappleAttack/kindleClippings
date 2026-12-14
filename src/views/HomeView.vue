<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import BookCover from '@/components/BookCover.vue'
import ClippingCard from '@/components/ClippingCard.vue'
import FileDrop from '@/components/FileDrop.vue'
import HighlightedText from '@/components/HighlightedText.vue'
import ImportProgress from '@/components/ImportProgress.vue'
import RichText from '@/components/RichText.vue'
import { clearBookInfoCache, coverProblem } from '@/composables/useBookInfo'
import { t } from '@/i18n'
import { useLibrary } from '@/composables/useLibrary'
import { usePreferences } from '@/composables/usePreferences'
import { countBooks, countClippings, formatDate } from '@/lib/format'
import { ImportError } from '@/lib/importFile'
import { groupBooksByAuthor } from '@/lib/group'
import { pickRandomQuote, type RandomQuote } from '@/lib/quote'
import { bookMatches, queryTerms, searchClippings } from '@/lib/search'
import { SORT_KEYS, sortBooks } from '@/lib/sort'

const { books, result, fileName, persisted, isSample, importing, importFile, loadSample, clear } =
  useLibrary()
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

const groups = computed(() =>
  prefs.groupByAuthor
    ? groupBooksByAuthor(matchingBooks.value, prefs.sort)
    : [{ key: 'all', label: '', books: matchingBooks.value }],
)

// Zugeklappte Autorengruppen. Bei einer Suche sind alle Gruppen offen, damit nichts verborgen bleibt.
const collapsed = ref(new Set<string>())
const isOpen = (key: string) => terms.value.length > 0 || !collapsed.value.has(key)
function toggleGroup(key: string) {
  const next = new Set(collapsed.value)
  if (!next.delete(key)) next.add(key)
  collapsed.value = next
}
function setAllGroups(open: boolean) {
  collapsed.value = open ? new Set() : new Set(groups.value.map((g) => g.key))
}

watch(query, () => (hitLimit.value = 30))

const quote = shallowRef<RandomQuote | undefined>()
function newQuote() {
  quote.value = pickRandomQuote(books.value)
}
watch(books, newQuote, { immediate: true })

// Trefferzahl für Screenreader, leicht verzögert, damit nicht jeder Tastendruck angesagt wird.
const searchStatus = ref('')
let statusTimer: ReturnType<typeof setTimeout> | undefined
watch(
  [terms, matchingBooks, hits],
  () => {
    clearTimeout(statusTimer)
    if (!terms.value.length) {
      searchStatus.value = ''
      return
    }
    statusTimer = setTimeout(() => {
      searchStatus.value = hasNoResults.value
        ? t('home.search.none', { query: query.value.trim() })
        : t('home.search.status', {
            books: countBooks(matchingBooks.value.length),
            hits: countClippings(hits.value.length),
          })
    }, 400)
  },
  { flush: 'post' },
)
onBeforeUnmount(() => clearTimeout(statusTimer))

const hasNoResults = computed(
  () => terms.value.length > 0 && !matchingBooks.value.length && !hits.value.length,
)

function resetSearch() {
  query.value = ''
  document.querySelector<HTMLInputElement>('[data-testid=search]')?.focus()
}

const errorTip = ref(false)
async function onFile(file: File) {
  error.value = null
  errorTip.value = false
  try {
    await importFile(file)
  } catch (e) {
    const code = e instanceof ImportError ? e.code : 'read'
    error.value = t(
      {
        emptyFile: 'home.error.emptyFile',
        notText: 'home.error.notText',
        notClippings: 'home.error.empty',
        read: 'home.error.read',
      }[code] as 'home.error.empty',
    )
    errorTip.value = code !== 'read'
  }
}
</script>

<template>
  <section v-if="!books.length" class="intro">
    <p class="lead"><RichText k="home.lead" /></p>

    <ol class="steps">
      <li>{{ t('home.step1') }}</li>
      <li><RichText k="home.step2" /></li>
      <li>{{ t('home.step3') }}</li>
    </ol>

    <ImportProgress v-if="importing" :progress="importing" />
    <FileDrop v-else @file="onFile" />
    <div v-if="error" class="error" role="alert" data-testid="import-error">
      <p>{{ error }}</p>
      <p v-if="errorTip" class="tip">{{ t('home.error.tip') }}</p>
    </div>

    <p class="sample">
      {{ t('home.noFileYet') }}
      <button type="button" class="link-button" data-testid="load-sample" @click="loadSample">
        {{ t('home.trySample') }}
      </button>
    </p>

    <details class="mobile-tip">
      <summary>{{ t('home.mobile.title') }}</summary>
      <p><RichText k="home.mobile.android" /></p>
      <p><RichText k="home.mobile.ios" /></p>
      <p>{{ t('home.mobile.stored') }}</p>
    </details>
  </section>

  <section v-else>
    <div class="toolbar">
      <p class="summary" data-testid="summary">
        {{ countBooks(books.length) }} · {{ countClippings(totalClippings) }}
        <span v-if="isSample" class="file">{{
          t('home.summary.fromFile', { name: t('home.summary.sample') })
        }}</span>
        <span v-else-if="fileName" class="file">{{
          t('home.summary.fromFile', { name: fileName })
        }}</span>
        <span v-if="result?.skipped" class="file">{{
          t('home.summary.skipped', { n: result.skipped })
        }}</span>
      </p>
      <div class="actions">
        <FileDrop compact @file="onFile" />
        <button type="button" class="link-button" data-testid="clear" @click="clear">
          {{ t('home.clear') }}
        </button>
      </div>
    </div>
    <p v-if="!persisted && !isSample" class="hint">
      {{ t('home.hint.tooBig') }}
    </p>
    <p v-if="isSample" class="hint">
      {{ t('home.hint.sample') }}
    </p>
    <div v-if="error" class="error" role="alert" data-testid="import-error">
      <p>{{ error }}</p>
      <p v-if="errorTip" class="tip">{{ t('home.error.tip') }}</p>
    </div>
    <ImportProgress v-if="importing" :progress="importing" />

    <aside v-if="quote && !terms.length" class="quote" data-testid="random-quote">
      <p class="quote-label">{{ t('home.quote.label') }}</p>
      <blockquote>{{ quote.clipping.content }}</blockquote>
      <p class="quote-source">
        <RouterLink :to="{ name: 'book', params: { id: quote.book.id } }">
          {{ quote.book.displayTitle }}
        </RouterLink>
        <span v-if="quote.book.displayAuthor"> · {{ quote.book.displayAuthor }}</span>
      </p>
      <button type="button" class="link-button" data-testid="new-quote" @click="newQuote">
        {{ t('home.quote.another') }}
      </button>
    </aside>

    <div class="controls">
      <input
        v-model="query"
        class="search"
        type="search"
        :placeholder="t('home.search.placeholder')"
        :aria-label="t('home.search.label')"
        data-testid="search"
      />
      <p class="sr-only" role="status" aria-live="polite" data-testid="search-status">
        {{ searchStatus }}
      </p>
      <label class="sort">
        <span>{{ t('home.sort') }}</span>
        <select v-model="prefs.sort" data-testid="sort">
          <option v-for="key in SORT_KEYS" :key="key" :value="key">
            {{ t(`sort.${key}`) }}
          </option>
        </select>
      </label>
    </div>

    <div v-if="hasNoResults" class="no-results" data-testid="no-results">
      <p class="no-results-title">{{ t('home.search.none', { query: query.trim() }) }}</p>
      <p>{{ t('home.search.noneTip') }}</p>
      <button type="button" class="link-button" data-testid="reset-search" @click="resetSearch">
        {{ t('home.search.reset') }}
      </button>
    </div>

    <h2 v-if="terms.length && !hasNoResults" class="section-title">
      {{ t('home.books') }} <span class="count">({{ matchingBooks.length }})</span>
    </h2>
    <div class="view-controls">
      <div class="segmented" role="group" :aria-label="t('home.view.label')">
        <button
          type="button"
          data-testid="view-cards"
          :aria-pressed="prefs.bookView === 'cards'"
          @click="prefs.bookView = 'cards'"
        >
          {{ t('home.view.cards') }}
        </button>
        <button
          type="button"
          data-testid="view-list"
          :aria-pressed="prefs.bookView === 'list'"
          @click="prefs.bookView = 'list'"
        >
          {{ t('home.view.list') }}
        </button>
      </div>
      <label class="check">
        <input v-model="prefs.groupByAuthor" type="checkbox" data-testid="group-author" />
        {{ t('home.groupByAuthor') }}
      </label>
      <label class="check">
        <input v-model="prefs.fetchCovers" type="checkbox" data-testid="fetch-covers" />
        {{ t('covers.toggle') }}
      </label>
      <span v-if="prefs.groupByAuthor && !terms.length" class="fold-all">
        <button
          type="button"
          class="link-button"
          data-testid="expand-all"
          @click="setAllGroups(true)"
        >
          {{ t('home.expandAll') }}
        </button>
        <button
          type="button"
          class="link-button"
          data-testid="collapse-all"
          @click="setAllGroups(false)"
        >
          {{ t('home.collapseAll') }}
        </button>
      </span>
    </div>

    <div class="covers-note" data-testid="covers-note">
      <p>
        {{ t('covers.privacy') }}
        <button
          v-if="prefs.fetchCovers"
          type="button"
          class="link-button"
          data-testid="clear-cover-cache"
          @click="clearBookInfoCache"
        >
          {{ t('covers.clearCache') }}
        </button>
      </p>
      <p
        v-if="prefs.fetchCovers && coverProblem"
        class="problem"
        role="status"
        data-testid="covers-problem"
      >
        {{ coverProblem === 'offline' ? t('covers.offline') : t('covers.error') }}
      </p>
    </div>

    <div v-if="!importing" class="books" :class="prefs.bookView" data-testid="book-list">
      <section v-for="group in groups" :key="group.key" class="group" data-testid="author-group">
        <h3 v-if="prefs.groupByAuthor" class="group-title">
          <button
            type="button"
            :aria-expanded="isOpen(group.key)"
            data-testid="group-toggle"
            @click="toggleGroup(group.key)"
          >
            <span class="chevron" aria-hidden="true">{{ isOpen(group.key) ? '▾' : '▸' }}</span>
            <span class="group-name">{{ group.label }}</span>
            <span class="count">{{ countBooks(group.books.length) }}</span>
          </button>
        </h3>
        <ul v-if="isOpen(group.key)" class="group-books">
          <li v-for="book in group.books" :key="book.id">
            <RouterLink :to="{ name: 'book', params: { id: book.id } }" class="book">
              <BookCover
                v-if="prefs.bookView === 'cards'"
                :title="book.displayTitle"
                :author="book.displayAuthor"
              />
              <span class="info">
                <span class="title">
                  <HighlightedText :text="book.displayTitle" :terms="terms" />
                </span>
                <span v-if="book.displayAuthor && !prefs.groupByAuthor" class="author">
                  <HighlightedText :text="book.displayAuthor" :terms="terms" />
                </span>
                <span class="meta">
                  {{ countClippings(book.clippings.length) }}
                  <template v-if="book.lastAddedAt && prefs.bookView === 'cards'">
                    {{ t('home.lastAdded', { date: formatDate(book.lastAddedAt) }) }}
                  </template>
                </span>
                <span v-if="prefs.bookView === 'cards'" class="bar" aria-hidden="true">
                  <span :style="{ width: `${(book.clippings.length / maxCount) * 100}%` }" />
                </span>
              </span>
            </RouterLink>
          </li>
        </ul>
      </section>
    </div>
    <p v-if="!matchingBooks.length && !hasNoResults" class="hint">{{ t('home.noBook') }}</p>

    <template v-if="terms.length">
      <h2 v-if="!hasNoResults" class="section-title" data-testid="hits-title">
        {{ t('home.hits') }} <span class="count">({{ hits.length }})</span>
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
        {{ t('home.moreHits', { n: Math.min(30, hits.length - hitLimit) }) }}
      </button>
      <p v-if="!hits.length && !hasNoResults" class="hint">{{ t('home.noHits') }}</p>
    </template>
  </section>
</template>

<style scoped>
.covers-note {
  margin: 0 0 1rem;
  color: var(--muted);
  font-size: 0.85rem;
}

.covers-note p {
  margin: 0.25rem 0;
}

.covers-note .problem {
  color: var(--accent);
  font-weight: 600;
}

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

.view-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  margin: 0.5rem 0 0.75rem;
  font-size: 0.9rem;
}

.segmented {
  display: inline-flex;
  border: 1px solid var(--border);
  border-radius: 999px;
  overflow: hidden;
}

.segmented button {
  min-height: 2rem;
  padding: 0.2rem 0.9rem;
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}

.segmented button[aria-pressed='true'] {
  background: var(--accent);
  color: var(--bg);
}

.check {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2rem;
  color: var(--muted);
  cursor: pointer;
}

.fold-all {
  display: inline-flex;
  gap: 0.9rem;
  margin-left: auto;
}

.group-title {
  margin: 0;
  font-size: 1rem;
}

.group-title button {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  width: 100%;
  min-height: 2.5rem;
  padding: 0.5rem 0.25rem;
  border: none;
  border-bottom: 1px solid var(--border);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.group-title button:hover {
  background: color-mix(in srgb, var(--accent) 5%, transparent);
}

.chevron {
  width: 1rem;
  color: var(--accent);
}

.group-name {
  font-weight: 600;
}

.group-title .count {
  margin-left: auto;
  font-size: 0.85rem;
}

.group-books {
  list-style: none;
  margin: 0;
  padding: 0;
}

.books.cards .group-books {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr));
  gap: 0.75rem;
  padding: 0.75rem 0;
}

.books.cards .book {
  height: 100%;
  box-sizing: border-box;
  padding: 0.8rem;
  border: 1px solid var(--border);
  border-radius: 10px;
}

.books.list .book {
  gap: 0.75rem;
  padding: 0.35rem 0.5rem;
}

.books.list .info {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.75rem;
}

.books.list .title {
  flex: 1 1 14rem;
  font-size: 1rem;
}

.books.list .meta {
  margin-left: auto;
  white-space: nowrap;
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

.books.cards .book {
  border-bottom: 1px solid var(--border);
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

.error p {
  margin: 0.25rem 0;
}

.error .tip {
  color: var(--muted);
  font-size: 0.9rem;
}

.no-results {
  margin: 1.5rem 0;
  padding: 1.25rem;
  border: 1px dashed var(--border);
  border-radius: 10px;
  text-align: center;
  color: var(--muted);
}

.no-results p {
  margin: 0.25rem 0;
}

.no-results-title {
  color: var(--text);
  font-weight: 600;
  overflow-wrap: anywhere;
}
</style>
