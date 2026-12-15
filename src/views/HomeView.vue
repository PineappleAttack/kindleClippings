<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, useTemplateRef, watch } from 'vue'
import BookList from '@/components/BookList.vue'
import ClippingCard from '@/components/ClippingCard.vue'
import FileDrop from '@/components/FileDrop.vue'
import ImportErrorMessage from '@/components/ImportErrorMessage.vue'
import ImportProgress from '@/components/ImportProgress.vue'
import QuoteCard from '@/components/QuoteCard.vue'
import RichText from '@/components/RichText.vue'
import { clearBookInfoCache, coverProblem } from '@/composables/useBookInfo'
import { t } from '@/i18n'
import type { MessageKey } from '@/i18n/de'
import { useLibrary, type ImportMode } from '@/composables/useLibrary'
import { usePreferences } from '@/composables/usePreferences'
import { countBooks, countClippings } from '@/lib/format'
import { ImportError, type ImportErrorCode } from '@/lib/importFile'
import { groupBooksByAuthor } from '@/lib/group'
import { pickRandomQuote, type RandomQuote } from '@/lib/quote'
import { bookMatches, queryTerms, searchClippings } from '@/lib/search'
import { SORT_KEYS, sortBooks } from '@/lib/sort'

const {
  books,
  result,
  fileName,
  persisted,
  isSample,
  importing,
  restoring,
  lastImport,
  importFile,
  loadSample,
  clear,
} = useLibrary()
const { prefs } = usePreferences()

/** Anzahl der Suchtreffer, die auf einmal angezeigt werden. */
const HITS_PAGE_SIZE = 30

const query = ref('')
const searchInput = useTemplateRef<HTMLInputElement>('searchInput')
const error = ref<string | null>(null)
const hitLimit = ref(HITS_PAGE_SIZE)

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

watch(query, () => (hitLimit.value = HITS_PAGE_SIZE))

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
  searchInput.value?.focus()
}

const IMPORT_ERROR_MESSAGES: Record<ImportErrorCode, MessageKey> = {
  emptyFile: 'home.error.emptyFile',
  tooLarge: 'home.error.tooLarge',
  notText: 'home.error.notText',
  notClippings: 'home.error.empty',
  read: 'home.error.read',
}

const errorTip = ref(false)

const importMessage = computed(() => {
  const summary = lastImport.value
  if (summary?.mode !== 'merge') return ''
  return summary.added ? t('home.merge.added', { n: summary.added }) : t('home.merge.none')
})
async function onFile(file: File, mode: ImportMode = 'replace') {
  error.value = null
  errorTip.value = false
  try {
    await importFile(file, mode)
  } catch (e) {
    const code = e instanceof ImportError ? e.code : 'read'
    error.value = t(IMPORT_ERROR_MESSAGES[code])
    errorTip.value = code !== 'read'
  }
}
</script>

<template>
  <p v-if="restoring && !books.length" class="hint" role="status" data-testid="restoring">
    {{ t('home.restoring') }}
  </p>

  <section v-else-if="!books.length" class="intro">
    <p class="lead"><RichText k="home.lead" /></p>

    <ol class="steps">
      <li>{{ t('home.step1') }}</li>
      <li><RichText k="home.step2" /></li>
      <li>{{ t('home.step3') }}</li>
    </ol>

    <ImportProgress v-if="importing" :progress="importing" />
    <FileDrop v-else @file="onFile" />
    <ImportErrorMessage v-if="error" :message="error" :show-tip="errorTip" />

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
        <FileDrop
          v-if="!isSample"
          compact
          :label="t('drop.merge')"
          :title="t('drop.mergeTitle')"
          data-testid="merge-file"
          @file="onFile($event, 'merge')"
        />
        <FileDrop
          compact
          :title="t('drop.anotherTitle')"
          data-testid="replace-file"
          @file="onFile($event, 'replace')"
        />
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
    <p v-if="importMessage && !error" class="hint" role="status" data-testid="merge-result">
      {{ importMessage }}
    </p>
    <ImportErrorMessage v-if="error" :message="error" :show-tip="errorTip" />
    <ImportProgress v-if="importing" :progress="importing" />

    <QuoteCard v-if="quote && !terms.length" :quote="quote" @another="newQuote" />

    <div class="controls">
      <input
        ref="searchInput"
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

    <BookList
      v-if="!importing"
      :groups="groups"
      :view="prefs.bookView"
      :grouped="prefs.groupByAuthor"
      :terms="terms"
      :max-count="maxCount"
      :is-open="isOpen"
      @toggle="toggleGroup"
    />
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
        @click="hitLimit += HITS_PAGE_SIZE"
      >
        {{ t('home.moreHits', { n: Math.min(HITS_PAGE_SIZE, hits.length - hitLimit) }) }}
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
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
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

.hint {
  color: var(--muted);
  font-size: 0.9rem;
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
