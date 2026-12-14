<script setup lang="ts">
import type { Clipping } from '@/lib/types'
import { TYPE_LABELS, formatDate, formatPosition } from '@/lib/format'

defineProps<{ clipping: Clipping }>()
</script>

<template>
  <article class="clipping" :class="clipping.type">
    <blockquote v-if="clipping.content" class="content">{{ clipping.content }}</blockquote>
    <p v-else class="content empty">{{ TYPE_LABELS[clipping.type] }}</p>
    <div v-for="note in clipping.notes" :key="note.index" class="note">
      <span class="note-label">Notiz</span>{{ note.content }}
    </div>
    <footer class="meta">
      <span v-if="clipping.type !== 'highlight'" class="badge">{{
        TYPE_LABELS[clipping.type]
      }}</span>
      <span>{{ formatPosition(clipping) }}</span>
      <time v-if="clipping.addedAt" :datetime="clipping.addedAt.toISOString()">
        {{ formatDate(clipping.addedAt) }}
      </time>
    </footer>
  </article>
</template>

<style scoped>
.clipping {
  padding: 1.25rem 0;
  border-bottom: 1px solid var(--border);
}

.content {
  margin: 0;
  font-family: Georgia, 'Iowan Old Style', 'Times New Roman', serif;
  font-size: 1.1rem;
  line-height: 1.65;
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
  gap: 0.4rem 1rem;
  margin-top: 0.6rem;
  color: var(--muted);
  font-size: 0.85rem;
}

.badge {
  font-weight: 600;
  color: var(--accent);
}
</style>
