<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import PreferencesMenu from '@/components/PreferencesMenu.vue'
import { t } from '@/i18n'
</script>

<template>
  <header class="app-header">
    <RouterLink to="/" class="app-title">{{ t('app.title') }}</RouterLink>
    <PreferencesMenu />
  </header>
  <main>
    <RouterView />
  </main>
</template>

<style scoped>
.app-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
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
