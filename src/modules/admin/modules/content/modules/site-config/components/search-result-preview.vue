<script setup lang="ts">
import FieldPreview from "../../../components/field-preview.vue";

/** Resultado de búsqueda tipo Google: título, URL y descripción. */
defineProps<{ title: string; description: string; siteUrl: string }>();
</script>

<template>
  <FieldPreview label="Resultado en Google" hint="así aparece al buscarte">
    <div class="w-full max-w-150 text-left">
      <p class="font-mono text-adm-xs text-secondary-400">
        {{ siteUrl }}
      </p>
      <p class="text-adm-lg text-info-DEFAULT mt-0.5 truncate">
        {{ title }}
      </p>
      <p class="text-adm-sm text-secondary-500 mt-1 line-clamp-2">
        {{ description }}
      </p>
    </div>
  </FieldPreview>
</template>
