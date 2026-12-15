<script setup lang="ts">
import { RouterLink } from 'vue-router'
import BookCover from '@/components/BookCover.vue'
import HighlightedText from '@/components/HighlightedText.vue'
import { t } from '@/i18n'
import { countBooks, countClippings, formatDate } from '@/lib/format'
import type { BookGroup } from '@/lib/group'
import type { BookView } from '@/composables/usePreferences'

defineProps<{
  groups: BookGroup[]
  view: BookView
  /** Zeigt Autorengruppen mit Überschrift und Auf-/Zuklappen. */
  grouped: boolean
  terms: string[]
  /** Größte Eintragszahl aller Bücher, für die Balken. */
  maxCount: number
  isOpen: (key: string) => boolean
}>()
defineEmits<{ toggle: [key: string] }>()
</script>

<template>
  <div class="books" :class="view" data-testid="book-list">
    <section v-for="group in groups" :key="group.key" class="group" data-testid="author-group">
      <h3 v-if="grouped" class="group-title">
        <button
          type="button"
          :aria-expanded="isOpen(group.key)"
          data-testid="group-toggle"
          @click="$emit('toggle', group.key)"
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
              v-if="view === 'cards'"
              :title="book.displayTitle"
              :author="book.displayAuthor"
            />
            <span class="info">
              <span class="title">
                <HighlightedText :text="book.displayTitle" :terms="terms" />
              </span>
              <span v-if="book.displayAuthor && !grouped" class="author">
                <HighlightedText :text="book.displayAuthor" :terms="terms" />
              </span>
              <span class="meta">
                {{ countClippings(book.clippings.length) }}
                <template v-if="book.lastAddedAt && view === 'cards'">
                  {{ t('home.lastAdded', { date: formatDate(book.lastAddedAt) }) }}
                </template>
              </span>
              <span v-if="view === 'cards'" class="bar" aria-hidden="true">
                <span :style="{ width: `${(book.clippings.length / maxCount) * 100}%` }" />
              </span>
            </span>
          </RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.count {
  color: var(--muted);
  font-weight: normal;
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
.meta {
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
</style>
