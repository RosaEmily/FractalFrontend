<script setup lang="ts">
defineProps<{
  label: string;
  total: number;
  unread: number;
}>();
</script>

<template>
  <div class="flex items-center gap-2">
    <h2
      class="font-mono text-adm-xs font-semibold tracking-wider text-secondary-500 uppercase"
    >
      {{ label }}
    </h2>
    <span class="font-mono text-adm-xs text-secondary-400">{{ total }}</span>
    <span
      v-if="unread"
      class="rounded-pill bg-accent-soft px-2 py-0.5 font-mono text-adm-xs font-semibold text-primary-600"
    >
      {{ unread }} sin leer
    </span>
  </div>
</template>
