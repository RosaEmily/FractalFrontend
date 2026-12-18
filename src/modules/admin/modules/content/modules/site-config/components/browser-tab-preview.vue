<script setup lang="ts">
import FieldPreview from "../../../components/field-preview.vue";

/** Pestaña del navegador: nombre del sitio / meta título y su dominio. */
defineProps<{ title: string; siteUrl: string }>();
</script>

<template>
  <FieldPreview label="Pestaña del navegador" hint="así se ve al abrir la web">
    <div class="w-full max-w-100">
      <div class="flex items-end gap-1">
        <div
          class="flex items-center gap-2 rounded-t-adm-md bg-surface-paper border border-line border-b-0 px-3 py-2 max-w-72"
        >
          <span
            class="size-4 shrink-0 rounded-adm-sm bg-primary-500 text-surface-paper font-display text-[0.5rem] font-bold grid place-items-center"
          >
            F
          </span>
          <span class="truncate text-adm-xs text-secondary-900">
            {{ title }}
          </span>
        </div>
      </div>
      <div
        class="rounded-adm-md rounded-tl-none border border-line bg-surface-paper px-3 py-2"
      >
        <span class="font-mono text-adm-xs text-secondary-400">
          {{ siteUrl }}
        </span>
      </div>
    </div>
  </FieldPreview>
</template>
