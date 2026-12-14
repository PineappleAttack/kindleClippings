<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import ClippingCard from '@/components/ClippingCard.vue'
import { useLibrary } from '@/composables/useLibrary'
import { TYPE_LABELS, pluralize } from '@/lib/format'
import type { ClippingType } from '@/lib/types'

const props = defineProps<{ id: string }>()
const { findBook } = useLibrary()

const book = computed(() => findBook(props.id))
const filter = ref<ClippingType | 'all'>('all')

const counts = computed(() => {
  const c: Partial<Record<ClippingType, number>> = {}
  for (const clip of book.value?.clippings ?? []) c[clip.type] = (c[clip.type] ?? 0) + 1
  return c
})

const types = computed(() => (Object.keys(counts.value) as ClippingType[]).sort())

const visible = computed(() =>
  (book.value?.clippings ?? []).filter((c) => filter.value === 'all' || c.type === filter.value),
)
</script>

<template>
  <RouterLink to="/" class="back">← Alle Bücher</RouterLink>

  <template v-if="book">
    <header class="book-header">
      <h1>{{ book.title }}</h1>
      <p v-if="book.author" class="author">{{ book.author }}</p>
    </header>

    <div v-if="types.length > 1" class="filters" role="group" aria-label="Einträge filtern">
      <button type="button" :aria-pressed="filter === 'all'" @click="filter = 'all'">
        Alle ({{ book.clippings.length }})
      </button>
      <button
        v-for="t in types"
        :key="t"
        type="button"
        :aria-pressed="filter === t"
        @click="filter = t"
      >
        {{ TYPE_LABELS[t] }} ({{ counts[t] }})
      </button>
    </div>
    <p v-else class="count">{{ pluralize(book.clippings.length, 'Eintrag', 'Einträge') }}</p>

    <ClippingCard v-for="c in visible" :key="c.index" :clipping="c" />
  </template>

  <p v-else class="missing">
    Dieses Buch ist nicht geladen. <RouterLink to="/">Clippings-Datei laden</RouterLink>
  </p>
</template>

<style scoped>
.back {
  display: inline-block;
  margin-bottom: 1rem;
  text-decoration: none;
  font-size: 0.9rem;
}

h1 {
  margin: 0;
  font-family: Georgia, 'Iowan Old Style', 'Times New Roman', serif;
  font-size: 1.75rem;
  line-height: 1.25;
}

.author,
.count,
.missing {
  color: var(--muted);
  margin: 0.25rem 0 0;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 1.25rem 0 0.25rem;
}

.filters button {
  padding: 0.3rem 0.8rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}

.filters button[aria-pressed='true'] {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--bg);
}
</style>
