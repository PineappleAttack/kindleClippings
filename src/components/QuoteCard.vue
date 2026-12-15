<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { t } from '@/i18n'
import type { RandomQuote } from '@/lib/quote'

defineProps<{ quote: RandomQuote }>()
defineEmits<{ another: [] }>()
</script>

<template>
  <aside class="quote" data-testid="random-quote">
    <p class="quote-label">{{ t('home.quote.label') }}</p>
    <blockquote>{{ quote.clipping.content }}</blockquote>
    <p class="quote-source">
      <RouterLink :to="{ name: 'book', params: { id: quote.book.id } }">
        {{ quote.book.displayTitle }}
      </RouterLink>
      <span v-if="quote.book.displayAuthor"> · {{ quote.book.displayAuthor }}</span>
    </p>
    <button type="button" class="link-button" data-testid="new-quote" @click="$emit('another')">
      {{ t('home.quote.another') }}
    </button>
  </aside>
</template>

<style scoped>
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
</style>
