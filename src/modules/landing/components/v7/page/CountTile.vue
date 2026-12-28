<script setup lang="ts">
import './page.css'

defineProps<{ count?: number; label: string; detail?: string; loading?: boolean }>()
</script>

<template>
  <p class="pg-count" role="status">
    <span v-if="loading" class="pg-tile build" aria-hidden="true">
      <svg viewBox="0 0 48 48">
        <path pathLength="1" d="M8 40h32" />
        <path pathLength="1" d="M12 40V24h24v16" />
        <path pathLength="1" d="M18 24V10h12v14" />
      </svg>
    </span>
    <span v-else-if="count !== undefined" class="pg-tile">{{ count }}</span>
    <span>
      <b>{{ label }}</b>
      <small v-if="detail">{{ detail }}</small>
    </span>
  </p>
</template>
