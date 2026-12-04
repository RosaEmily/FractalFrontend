<script setup lang="ts">
/** Cabecera de las pantallas de alta y edición de programa. */
defineProps<{ title: string }>();
</script>

<template>
  <header class="mb-[1.375rem]">
    <p class="font-mono text-adm-xs uppercase tracking-[0.08em] text-secondary-400">
      Programas
    </p>
    <h1 class="mt-1 font-display text-[1.625rem] font-bold text-secondary-900">
      {{ title }}
    </h1>
  </header>
</template>
