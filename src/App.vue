<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <header class="app-header">
    <RouterLink to="/" class="app-title">Kindle Clippings</RouterLink>
  </header>
  <main>
    <RouterView />
  </main>
</template>

<style scoped>
.app-header {
  padding: 1rem 0;
  border-bottom: 1px solid var(--border);
  margin-bottom: 1.5rem;
}

.app-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: inherit;
  text-decoration: none;
}
</style>
