<script setup lang="ts">
import { computed } from 'vue'
import { highlightParts } from '@/lib/search'

const props = defineProps<{ text: string; terms?: string[] }>()
const parts = computed(() => highlightParts(props.text, props.terms ?? []))
</script>

<template>
  <template v-for="(part, i) in parts" :key="i">
    <mark v-if="part.match">{{ part.text }}</mark>
    <template v-else>{{ part.text }}</template>
  </template>
</template>

<style scoped>
mark {
  background: color-mix(in srgb, var(--accent) 30%, transparent);
  color: inherit;
  border-radius: 3px;
  padding: 0 0.1em;
}
</style>
