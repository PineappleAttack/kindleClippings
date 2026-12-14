<script setup lang="ts">
import { computed } from 'vue'
import { t, type MessageKey } from '@/i18n'

/** Zeigt eine Übersetzung mit einfachen <code>- und <strong>-Auszeichnungen, ohne v-html. */
const props = defineProps<{ k: MessageKey }>()

const parts = computed(() => {
  const out: { tag?: 'code' | 'strong'; text: string }[] = []
  for (const piece of t(props.k).split(/(<(?:code|strong)>.*?<\/(?:code|strong)>)/)) {
    const m = /^<(code|strong)>(.*)<\/\1>$/.exec(piece)
    if (m) out.push({ tag: m[1] as 'code' | 'strong', text: m[2]! })
    else if (piece) out.push({ text: piece })
  }
  return out
})
</script>

<template>
  <template v-for="(p, i) in parts" :key="i">
    <code v-if="p.tag === 'code'">{{ p.text }}</code>
    <strong v-else-if="p.tag === 'strong'">{{ p.text }}</strong>
    <template v-else>{{ p.text }}</template>
  </template>
</template>
