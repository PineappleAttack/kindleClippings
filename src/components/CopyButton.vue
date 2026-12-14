<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { t } from '@/i18n'

const props = defineProps<{ text: string | (() => string); label?: string }>()

const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

async function writeText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return
  } catch {
    // Fallback für Browser ohne Clipboard-API oder ohne Berechtigung.
  }
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  document.execCommand('copy')
  area.remove()
}

async function copy() {
  await writeText(typeof props.text === 'function' ? props.text() : props.text)
  copied.value = true
  clearTimeout(timer)
  timer = setTimeout(() => (copied.value = false), 1600)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <button type="button" class="copy" @click="copy">
    <span aria-live="polite">{{ copied ? t('copy.done') : (label ?? t('copy.copy')) }}</span>
  </button>
</template>

<style scoped>
.copy {
  min-height: 2rem;
  padding: 0.15rem 0.7rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}

.copy:hover {
  border-color: var(--accent);
}
</style>
