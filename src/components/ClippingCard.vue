<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { Book, Clipping } from '@/lib/types'
import { t } from '@/i18n'
import { formatDate, formatPosition, typeLabel } from '@/lib/format'
import { clippingToText } from '@/lib/export'
import CopyButton from './CopyButton.vue'
import HighlightedText from './HighlightedText.vue'

defineProps<{
  clipping: Clipping
  book: Book
  /** Zeigt den Buchtitel als Link über dem Eintrag (für Suchtreffer). */
  showBook?: boolean
  terms?: string[]
  query?: string
}>()
</script>

<template>
  <article class="clipping" :class="clipping.type" data-testid="clipping">
    <p v-if="showBook" class="from">
      <RouterLink :to="{ name: 'book', params: { id: book.id }, query: query ? { q: query } : {} }">
        {{ book.displayTitle }}
      </RouterLink>
      <span v-if="book.displayAuthor"> · {{ book.displayAuthor }}</span>
    </p>
    <blockquote v-if="clipping.content" class="content">
      <HighlightedText :text="clipping.content" :terms="terms" />
    </blockquote>
    <p v-else class="content empty">{{ typeLabel(clipping.type) }}</p>
    <div v-for="note in clipping.notes" :key="note.index" class="note">
      <span class="note-label">{{ t('type.note') }}</span><HighlightedText
        :text="note.content"
        :terms="terms"
      />
    </div>
    <footer class="meta">
      <span v-if="clipping.type !== 'highlight'" class="badge">{{ typeLabel(clipping.type) }}</span>
      <span>{{ formatPosition(clipping) }}</span>
      <time v-if="clipping.addedAt" :datetime="clipping.addedAt.toISOString()">
        {{ formatDate(clipping.addedAt) }}
      </time>
      <CopyButton class="copy no-print" :text="() => clippingToText(book, clipping)" />
    </footer>
  </article>
</template>

<style scoped>
.clipping {
  padding: 1.25rem 0;
  border-bottom: 1px solid var(--border);
}

.from {
  margin: 0 0 0.5rem;
  color: var(--muted);
  font-size: 0.9rem;
}

.content {
  margin: 0;
  font-family: Georgia, 'Iowan Old Style', 'Times New Roman', serif;
  font-size: 1.15rem;
  line-height: 1.7;
  white-space: pre-line;
}

.clipping.highlight .content {
  border-left: 3px solid var(--accent);
  padding-left: 1rem;
}

.content.empty {
  color: var(--muted);
  font-style: italic;
}

.note {
  margin: 0.75rem 0 0 1rem;
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  background: color-mix(in srgb, var(--accent) 8%, transparent);
  white-space: pre-line;
}

.note-label {
  font-weight: 600;
  margin-right: 0.5rem;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 1rem;
  margin-top: 0.6rem;
  color: var(--muted);
  font-size: 0.85rem;
}

.badge {
  font-weight: 600;
  color: var(--accent);
}

.copy {
  margin-left: auto;
}
</style>
