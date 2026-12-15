<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import BookCover from '@/components/BookCover.vue'
import ClippingCard from '@/components/ClippingCard.vue'
import CopyButton from '@/components/CopyButton.vue'
import { peekBookInfo, requestBookInfo, retryTick } from '@/composables/useBookInfo'
import { locale, t } from '@/i18n'
import { useLibrary } from '@/composables/useLibrary'
import { usePreferences } from '@/composables/usePreferences'
import { groupClippings, resolveGrouping, RESOLVED_GROUPINGS } from '@/lib/group'
import { bookToMarkdown, markdownFileName } from '@/lib/export'
import { countClippings, typeLabel } from '@/lib/format'
import { queryTerms } from '@/lib/search'
import { sortBooks } from '@/lib/sort'
import type { ClippingType } from '@/lib/types'

const props = defineProps<{ id: string }>()
const route = useRoute()
const router = useRouter()
const { books, findBook, restoring } = useLibrary()
const { prefs } = usePreferences()

const book = computed(() => findBook(props.id))
const filter = ref<ClippingType | 'all'>('all')

const terms = computed(() => queryTerms(typeof route.query.q === 'string' ? route.query.q : ''))

const counts = computed(() => {
  const c: Partial<Record<ClippingType, number>> = {}
  for (const clip of book.value?.clippings ?? []) c[clip.type] = (c[clip.type] ?? 0) + 1
  return c
})

const types = computed(() => (Object.keys(counts.value) as ClippingType[]).sort())

const visible = computed(() =>
  (book.value?.clippings ?? []).filter((c) => filter.value === 'all' || c.type === filter.value),
)

const grouping = computed(() => resolveGrouping(prefs.grouping, book.value?.clippings ?? []))
const groups = computed(() => groupClippings(visible.value, grouping.value))

// Zusatzinfos von Open Library, nur wenn die Option aktiv ist (die Cover-Komponente stößt die Suche an).
watch(
  [() => prefs.fetchCovers, book, retryTick],
  () => {
    if (prefs.fetchCovers && book.value) {
      requestBookInfo(book.value.displayTitle, book.value.displayAuthor)
    }
  },
  { immediate: true },
)
const info = computed(() =>
  prefs.fetchCovers && book.value
    ? peekBookInfo(book.value.displayTitle, book.value.displayAuthor)
    : undefined,
)
const details = computed(() => {
  const i = info.value
  if (!i) return []
  const rows: { label: string; value: string }[] = []
  if (i.year) rows.push({ label: t('covers.year'), value: String(i.year) })
  if (i.pages) rows.push({ label: t('covers.pages'), value: i.pages.toLocaleString(locale.value) })
  if (i.subjects.length) rows.push({ label: t('covers.subjects'), value: i.subjects.join(', ') })
  return rows
})

// Vorheriges und nächstes Buch in der Reihenfolge der Bücherliste.
const neighbours = computed(() => {
  const list = sortBooks(books.value, prefs.sort)
  const i = list.findIndex((b) => b.id === props.id)
  return { prev: i > 0 ? list[i - 1] : undefined, next: i >= 0 ? list[i + 1] : undefined }
})

function download() {
  if (!book.value) return
  const blob = new Blob([bookToMarkdown(book.value)], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = markdownFileName(book.value)
  a.click()
  URL.revokeObjectURL(url)
}

function print() {
  window.print()
}

function go(target?: { id: string }) {
  if (target) router.push({ name: 'book', params: { id: target.id } })
}

function onKey(e: KeyboardEvent) {
  const el = e.target as HTMLElement | null
  if (e.altKey || e.ctrlKey || e.metaKey || el?.matches('input, select, textarea')) return
  if (e.key === 'ArrowLeft') go(neighbours.value.prev)
  if (e.key === 'ArrowRight') go(neighbours.value.next)
}

function scrollToFirstMatch() {
  if (!terms.value.length) return
  nextTick(() => document.querySelector('main mark')?.scrollIntoView({ block: 'center' }))
}

watch(
  () => props.id,
  () => (filter.value = 'all'),
)
onMounted(() => {
  window.addEventListener('keydown', onKey)
  scrollToFirstMatch()
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <RouterLink to="/" class="back no-print">{{ t('book.back') }}</RouterLink>

  <template v-if="book">
    <header class="book-header">
      <BookCover :title="book.displayTitle" :author="book.displayAuthor" large />
      <div>
        <h1 data-testid="book-title">{{ book.displayTitle }}</h1>
        <p v-if="book.displayAuthor" class="author">{{ book.displayAuthor }}</p>
        <p class="count">{{ countClippings(book.clippings.length) }}</p>
        <dl v-if="details.length" class="details" data-testid="book-details">
          <template v-for="row in details" :key="row.label">
            <dt>{{ row.label }}</dt>
            <dd>{{ row.value }}</dd>
          </template>
        </dl>
        <p v-if="details.length" class="source">{{ t('covers.source') }}</p>
      </div>
    </header>

    <div class="actions no-print">
      <CopyButton :text="() => bookToMarkdown(book!)" :label="t('book.copyMarkdown')" />
      <button type="button" class="action" data-testid="download-md" @click="download">
        {{ t('book.downloadMarkdown') }}
      </button>
      <button type="button" class="action" data-testid="print" @click="print">
        {{ t('book.print') }}
      </button>
    </div>

    <div
      v-if="types.length > 1"
      class="filters no-print"
      role="group"
      :aria-label="t('book.filter.label')"
    >
      <button type="button" :aria-pressed="filter === 'all'" @click="filter = 'all'">
        {{ t('book.filter.all') }} ({{ book.clippings.length }})
      </button>
      <button
        v-for="type in types"
        :key="type"
        type="button"
        :aria-pressed="filter === type"
        @click="filter = type"
      >
        {{ typeLabel(type) }} ({{ counts[type] }})
      </button>
    </div>

    <div class="grouping no-print" role="group" :aria-label="t('book.group.label')">
      <span class="grouping-label">{{ t('book.group.title') }}</span>
      <button
        v-for="g in RESOLVED_GROUPINGS"
        :key="g"
        type="button"
        :data-testid="`group-${g}`"
        :aria-pressed="grouping === g"
        @click="prefs.grouping = g"
      >
        {{ t(`book.group.${g}`) }}
      </button>
    </div>

    <section
      v-for="group in groups"
      :key="group.key"
      class="clipping-group"
      data-testid="clipping-group"
    >
      <h2 v-if="group.label" class="group-heading" data-testid="group-heading">
        {{ group.label }}
        <span class="group-count">{{ group.clippings.length }}</span>
      </h2>
      <ClippingCard
        v-for="c in group.clippings"
        :key="c.index"
        :clipping="c"
        :book="book"
        :terms="terms"
      />
    </section>

    <nav class="pager no-print" :aria-label="t('book.pager.label')">
      <RouterLink
        v-if="neighbours.prev"
        :to="{ name: 'book', params: { id: neighbours.prev.id } }"
        rel="prev"
        data-testid="prev-book"
      >
        <small>{{ t('book.prev') }}</small>
        {{ neighbours.prev.displayTitle }}
      </RouterLink>
      <span v-else />
      <RouterLink
        v-if="neighbours.next"
        :to="{ name: 'book', params: { id: neighbours.next.id } }"
        rel="next"
        class="next"
        data-testid="next-book"
      >
        <small>{{ t('book.next') }}</small>
        {{ neighbours.next.displayTitle }}
      </RouterLink>
    </nav>
  </template>

  <p v-else-if="restoring" class="missing" role="status">{{ t('home.restoring') }}</p>
  <p v-else class="missing">
    {{ t('book.missing') }} <RouterLink to="/">{{ t('book.loadFile') }}</RouterLink>
  </p>
</template>

<style scoped>
.details {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.15rem 0.75rem;
  margin: 0.5rem 0 0;
  font-size: 0.85rem;
}

.details dt {
  color: var(--muted);
}

.details dd {
  margin: 0;
}

.source {
  margin: 0.25rem 0 0;
  color: var(--muted);
  font-size: 0.75rem;
}

.back {
  display: inline-block;
  margin-bottom: 1rem;
  padding: 0.3rem 0;
  text-decoration: none;
  font-size: 0.9rem;
}

.book-header {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

h1 {
  margin: 0;
  font-family: Georgia, 'Iowan Old Style', 'Times New Roman', serif;
  font-size: 1.75rem;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.author,
.count,
.missing {
  color: var(--muted);
  margin: 0.25rem 0 0;
}

.actions,
.filters,
.grouping {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1.25rem;
}

.action,
.filters button,
.grouping button {
  min-height: 2rem;
  padding: 0.2rem 0.8rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}

.action:hover {
  border-color: var(--accent);
}

.grouping {
  align-items: center;
}

.grouping-label {
  color: var(--muted);
  font-size: 0.85rem;
}

.group-heading {
  position: sticky;
  top: 0;
  z-index: 1;
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  margin: 1.75rem 0 0;
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--border);
  background: var(--bg);
  font-size: 1rem;
}

.group-count {
  color: var(--muted);
  font-size: 0.85rem;
  font-weight: normal;
}

.filters button[aria-pressed='true'],
.grouping button[aria-pressed='true'] {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--bg);
}

.pager {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 2rem;
}

.pager a {
  display: grid;
  max-width: 48%;
  padding: 0.6rem 0.9rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  color: inherit;
  text-decoration: none;
  font-family: Georgia, 'Iowan Old Style', serif;
  overflow-wrap: anywhere;
}

.pager a:hover {
  border-color: var(--accent);
}

.pager small {
  color: var(--muted);
  font-family: system-ui, sans-serif;
}

.pager .next {
  text-align: right;
  margin-left: auto;
}

@media (max-width: 600px) {
  h1 {
    font-size: 1.4rem;
  }
}
</style>
