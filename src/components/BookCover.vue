<script setup lang="ts">
import { computed } from 'vue'
import { hueFor, initials } from '@/lib/display'

const props = defineProps<{ title: string; large?: boolean }>()
const style = computed(() => ({ '--hue': hueFor(props.title) }))
</script>

<template>
  <span class="cover" :class="{ large }" :style="style" aria-hidden="true">{{
    initials(title)
  }}</span>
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
}

.cover.large {
  width: 4.25rem;
  height: 5.75rem;
  font-size: 1.5rem;
}
</style>
