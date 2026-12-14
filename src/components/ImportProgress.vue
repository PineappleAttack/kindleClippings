<script setup lang="ts">
import { computed } from 'vue'
import type { ImportProgress } from '@/lib/importFile'
import { t } from '@/i18n'

const props = defineProps<{ progress: ImportProgress; fileName?: string }>()

const reading = computed(() => props.progress.phase === 'reading')
const percent = computed(() => Math.round(props.progress.fraction * 100))
const label = computed(() =>
  reading.value ? t('import.reading', { n: percent.value }) : t('import.parsing'),
)
</script>

<template>
  <div class="import" data-testid="import-progress" aria-busy="true">
    <p class="label" role="status">{{ label }}</p>
    <div
      class="track"
      role="progressbar"
      :aria-label="t('import.label')"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="reading ? percent : undefined"
      :aria-valuetext="label"
    >
      <span class="fill" :class="{ indeterminate: !reading }" :style="{ width: `${percent}%` }" />
    </div>
    <ul class="skeleton" aria-hidden="true" data-testid="skeleton">
      <li v-for="n in 4" :key="n">
        <span class="cover" />
        <span class="lines"><span /><span /><span /></span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.label {
  margin: 0 0 0.5rem;
  color: var(--muted);
  font-size: 0.9rem;
}

.track {
  height: 6px;
  border-radius: 3px;
  background: var(--border);
  overflow: hidden;
}

.fill {
  display: block;
  height: 100%;
  background: var(--accent);
  transition: width 0.15s;
}

.fill.indeterminate {
  width: 40% !important;
  animation: slide 1.1s ease-in-out infinite alternate;
}

.skeleton {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr));
  gap: 0.75rem;
  margin: 1.25rem 0 0;
  padding: 0;
  list-style: none;
}

.skeleton li {
  display: flex;
  gap: 1rem;
  padding: 0.8rem;
  border: 1px solid var(--border);
  border-radius: 10px;
}

.cover,
.lines span {
  display: block;
  border-radius: 4px;
  background: color-mix(in srgb, var(--muted) 22%, transparent);
  animation: pulse 1.4s ease-in-out infinite;
}

.cover {
  flex: none;
  width: 3.5rem;
  height: 5rem;
}

.lines {
  display: grid;
  flex: 1;
  align-content: center;
  gap: 0.5rem;
}

.lines span {
  height: 0.7rem;
}

.lines span:nth-child(2) {
  width: 70%;
}

.lines span:nth-child(3) {
  width: 40%;
}

@keyframes slide {
  from {
    margin-left: 0;
  }
  to {
    margin-left: 60%;
  }
}

@keyframes pulse {
  50% {
    opacity: 0.45;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fill.indeterminate,
  .cover,
  .lines span {
    animation: none;
  }
}
</style>
