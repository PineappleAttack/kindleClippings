<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{ compact?: boolean }>()
const emit = defineEmits<{ file: [file: File] }>()

const dragging = ref(false)
const input = ref<HTMLInputElement>()

function onChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (file) emit('file', file)
  ;(e.target as HTMLInputElement).value = ''
}

function onDrop(e: DragEvent) {
  dragging.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) emit('file', file)
}
</script>

<template>
  <label
    class="drop"
    :class="{ dragging, compact: props.compact }"
    @dragover.prevent="dragging = true"
    @dragleave="dragging = false"
    @drop.prevent="onDrop"
  >
    <input ref="input" type="file" accept=".txt,text/plain" @change="onChange" />
    <template v-if="props.compact">Andere Datei laden</template>
    <template v-else>
      <strong>My Clippings.txt hier ablegen</strong>
      <span>oder klicken, um die Datei auszuwählen</span>
      <small
        >Du findest sie auf dem Kindle im Ordner <code>documents</code>. Die Datei bleibt in deinem
        Browser.</small
      >
    </template>
  </label>
</template>

<style scoped>
.drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  padding: 3rem 1.5rem;
  border: 2px dashed var(--border);
  border-radius: 12px;
  text-align: center;
  cursor: pointer;
  transition:
    border-color 0.15s,
    background 0.15s;
}

.drop:hover,
.drop.dragging,
.drop:focus-within {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 6%, transparent);
}

.drop small {
  color: var(--muted);
  margin-top: 0.5rem;
}

.drop.compact {
  display: inline-flex;
  padding: 0.4rem 0.9rem;
  border-width: 1px;
  border-style: solid;
  border-radius: 999px;
  font-size: 0.9rem;
}

input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}
</style>
