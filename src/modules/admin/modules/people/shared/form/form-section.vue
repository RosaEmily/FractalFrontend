<script setup lang="ts">
/** Sección de un formulario largo: título y sus campos, con aire entre secciones. */
defineProps<{ title: string; description?: string }>();
</script>

<template>
  <section class="space-y-4 pt-2 first:pt-0">
    <header class="border-b border-line-soft pb-2">
      <h3 class="font-display text-adm-md font-bold text-secondary-900">
        {{ title }}
      </h3>
      <p v-if="description" class="mt-0.5 text-adm-xs text-secondary-400">
        {{ description }}
      </p>
    </header>
    <slot />
  </section>
</template>
