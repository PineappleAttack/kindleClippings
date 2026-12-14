<script setup lang="ts">
import { computed } from 'vue'
import { FONT_SIZES, usePreferences } from '@/composables/usePreferences'

const { prefs, cycleTheme, changeFont } = usePreferences()

const THEME_LABELS = { system: 'Automatisch', light: 'Hell', dark: 'Dunkel' } as const
const themeLabel = computed(() => THEME_LABELS[prefs.theme])
</script>

<template>
  <div class="prefs" role="group" aria-label="Darstellung">
    <button
      type="button"
      data-testid="theme-toggle"
      :title="`Design wechseln (aktuell: ${themeLabel})`"
      @click="cycleTheme"
    >
      <span aria-hidden="true">◐</span> {{ themeLabel }}
    </button>
    <button
      type="button"
      data-testid="font-smaller"
      aria-label="Schrift verkleinern"
      :disabled="prefs.fontStep === 0"
      @click="changeFont(-1)"
    >
      A−
    </button>
    <button
      type="button"
      data-testid="font-larger"
      aria-label="Schrift vergrößern"
      :disabled="prefs.fontStep === FONT_SIZES.length - 1"
      @click="changeFont(1)"
    >
      A+
    </button>
  </div>
</template>

<style scoped>
.prefs {
  display: flex;
  gap: 0.4rem;
}

button {
  min-height: 2.25rem;
  min-width: 2.25rem;
  padding: 0.2rem 0.7rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}

button:hover:not(:disabled) {
  border-color: var(--accent);
}

button:disabled {
  opacity: 0.4;
  cursor: default;
}
</style>
