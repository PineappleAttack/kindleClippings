<script setup lang="ts">
import { t } from '@/i18n'

defineProps<{
  message: string
  /** Zeigt zusätzlich den Hinweis, wie die Datei aussehen sollte. */
  showTip?: boolean
}>()
</script>

<template>
  <div class="error" role="alert" data-testid="import-error">
    <p>{{ message }}</p>
    <p v-if="showTip" class="tip">{{ t('home.error.tip') }}</p>
  </div>
</template>

<style scoped>
.error {
  color: #c0392b;
}

.error p {
  margin: 0.25rem 0;
}

.error .tip {
  color: var(--muted);
  font-size: 0.9rem;
}
</style>
