<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import FileDrop from '@/components/FileDrop.vue'
import { useLibrary } from '@/composables/useLibrary'
import { formatDate, pluralize } from '@/lib/format'

const { books, result, fileName, persisted, importFile, clear } = useLibrary()
const query = ref('')
const error = ref<string | null>(null)

const totalClippings = computed(() => books.value.reduce((n, b) => n + b.clippings.length, 0))

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return books.value
  return books.value.filter(
    (b) => b.title.toLowerCase().includes(q) || b.author?.toLowerCase().includes(q),
  )
})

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
    <p>
      Lade deine <code>My Clippings.txt</code> vom Kindle, um deine Markierungen und Notizen nach
      Buch sortiert zu lesen.
    </p>
    <FileDrop @file="onFile" />
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section>

  <section v-else>
    <div class="toolbar">
      <p class="summary">
        {{ pluralize(books.length, 'Buch', 'Bücher') }} ·
        {{ pluralize(totalClippings, 'Eintrag', 'Einträge') }}
        <span v-if="fileName" class="file">aus {{ fileName }}</span>
        <span v-if="result?.skipped" class="file">({{ result.skipped }} nicht lesbar)</span>
      </p>
      <div class="actions">
        <FileDrop compact @file="onFile" />
        <button type="button" class="link-button" @click="clear">Daten löschen</button>
      </div>
    </div>
    <p v-if="!persisted" class="hint">
      Die Datei ist zu groß, um sie im Browser zu speichern. Du musst sie beim nächsten Besuch
      erneut laden.
    </p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <input
      v-model="query"
      class="search"
      type="search"
      placeholder="Nach Titel oder Autor suchen"
      aria-label="Bücher durchsuchen"
    />

    <ul class="books">
      <li v-for="book in filtered" :key="book.id">
        <RouterLink :to="{ name: 'book', params: { id: book.id } }" class="book">
          <span class="title">{{ book.title }}</span>
          <span v-if="book.author" class="author">{{ book.author }}</span>
          <span class="meta">
            {{ pluralize(book.clippings.length, 'Eintrag', 'Einträge') }}
            <template v-if="book.lastAddedAt">
              · zuletzt {{ formatDate(book.lastAddedAt) }}</template
            >
          </span>
        </RouterLink>
      </li>
    </ul>
    <p v-if="!filtered.length" class="hint">Kein Buch gefunden.</p>
  </section>
</template>

<style scoped>
.intro {
  display: grid;
  gap: 1.5rem;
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
  color: var(--muted);
  cursor: pointer;
  font: inherit;
  font-size: 0.9rem;
  text-decoration: underline;
}

.search {
  width: 100%;
  margin: 1.25rem 0 0.5rem;
  padding: 0.6rem 0.9rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
}

.books {
  list-style: none;
  margin: 0;
  padding: 0;
}

.book {
  display: grid;
  gap: 0.1rem;
  padding: 0.9rem 0.5rem;
  border-bottom: 1px solid var(--border);
  color: inherit;
  text-decoration: none;
}

.book:hover {
  background: color-mix(in srgb, var(--accent) 5%, transparent);
}

.title {
  font-family: Georgia, 'Iowan Old Style', 'Times New Roman', serif;
  font-size: 1.1rem;
  font-weight: 600;
}

.author,
.meta,
.hint {
  color: var(--muted);
  font-size: 0.9rem;
}

.error {
  color: #c0392b;
}
</style>
