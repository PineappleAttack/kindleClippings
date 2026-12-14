<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { peekBookInfo, requestBookInfo, retryTick } from '@/composables/useBookInfo'
import { usePreferences } from '@/composables/usePreferences'
import { hueFor, initials } from '@/lib/display'
import { coverUrl } from '@/lib/openLibrary'
import { t } from '@/i18n'

const props = defineProps<{ title: string; author?: string; large?: boolean }>()
const { prefs } = usePreferences()

const root = ref<HTMLElement>()
const visible = ref(false)
const style = computed(() => ({ '--hue': hueFor(props.title) }))

// Cover werden erst gesucht, wenn sie sichtbar werden, damit bei langen Listen nicht alle Bücher auf einmal angefragt werden.
let observer: IntersectionObserver | undefined
onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') {
    visible.value = true
    return
  }
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        visible.value = true
        observer?.disconnect()
      }
    },
    { rootMargin: '200px' },
  )
  if (root.value) observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())

watch(
  [() => prefs.fetchCovers, visible, retryTick, () => props.title, () => props.author],
  () => {
    if (prefs.fetchCovers && visible.value) requestBookInfo(props.title, props.author)
  },
  { immediate: true },
)
const info = computed(() =>
  prefs.fetchCovers ? peekBookInfo(props.title, props.author) : undefined,
)
const src = computed(() => (info.value?.coverId ? coverUrl(info.value.coverId) : undefined))

// Ein Cover, das nicht lädt (404, offline, blockiert), fällt auf den Platzhalter zurück.
const loaded = ref(false)
const failed = ref(false)
watch(src, () => {
  loaded.value = false
  failed.value = false
})
</script>

<template>
  <span ref="root" class="cover" :class="{ large }" :style="style" :aria-hidden="!loaded">
    <span aria-hidden="true">{{ initials(title) }}</span>
    <img
      v-if="src && !failed"
      class="image"
      :class="{ loaded }"
      :src="src"
      :alt="loaded ? t('covers.coverAlt', { title }) : ''"
      loading="lazy"
      decoding="async"
      referrerpolicy="no-referrer"
      data-testid="cover-image"
      @load="loaded = true"
      @error="failed = true"
    />
  </span>
</template>

<style scoped>
.cover {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 3.75rem;
  border-radius: 3px 7px 7px 3px;
  border-left: 5px solid hsl(var(--hue) 45% 22%);
  background: linear-gradient(135deg, hsl(var(--hue) 50% 42%), hsl(var(--hue) 55% 30%));
  color: #fff;
  font-family: Georgia, 'Iowan Old Style', serif;
  font-weight: 700;
  font-size: 1rem;
  letter-spacing: 0.02em;
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
  user-select: none;
  position: relative;
  overflow: hidden;
}

.image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 0.2s;
}

.image.loaded {
  opacity: 1;
}

.cover.large {
  width: 4.25rem;
  height: 5.75rem;
  font-size: 1.5rem;
}
</style>
