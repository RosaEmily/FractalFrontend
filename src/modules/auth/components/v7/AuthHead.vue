<script setup lang="ts">
/** Cabecera del carnet: sello, lugar, título de la pantalla y bajada. */
import AuthIcon from "./AuthIcon.vue";
import type { AuthIconName } from "../../constants/icons";

defineProps<{ icon: AuthIconName; title: string; amber?: boolean }>();
</script>

<template>
  <header class="acc-hd" :class="{ amber }">
    <span class="acc-hd-ico"><AuthIcon :name="icon" /></span>
    <div>
      <span class="acc-place">Centro BIM · Trujillo</span>
      <h2 tabindex="-1">{{ title }}</h2>
      <p v-if="$slots.default" class="acc-sub"><slot /></p>
    </div>
    <svg class="acc-art" viewBox="0 0 120 100" aria-hidden="true">
      <path
        d="M10 68l50 29 50-29-50-29zM10 68v-10l50-29 50 29v10M10 58l50 29 50-29M60 87v10M22 44l38 22 38-22-38-22zM22 44v-10l38-22 38 22v10M22 34l38 22 38-22M60 56v10"
      />
    </svg>
  </header>
</template>
