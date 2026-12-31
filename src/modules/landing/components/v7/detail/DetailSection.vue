<script setup lang="ts">
/** Sección del detalle: título y bajada. */
import { useId } from "vue";

defineProps<{ title: string; sub?: string }>();

const id = useId();
</script>

<template>
  <section class="dt-sec" :aria-labelledby="id">
    <h2 :id="id">{{ title }}</h2>
    <p v-if="sub" class="dt-sub">{{ sub }}</p>
    <slot />
  </section>
</template>
