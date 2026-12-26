<script setup lang="ts">
/**
 * Imagen subida desde el panel, de cualquier proporción: entra completa sobre sí
 * misma desenfocada. Sin imagen (o si falla) no pinta nada y queda lo de abajo.
 */
import { ref, watch } from 'vue'

const props = defineProps<{ src?: string | null; alt?: string }>()

const loaded = ref(false)
const wide = ref(false)
const failed = ref(false)
watch(() => props.src, () => { loaded.value = wide.value = failed.value = false })

function onLoad(event: Event) {
  const img = event.target as HTMLImageElement
  wide.value = img.naturalWidth >= img.naturalHeight * 1.2
  loaded.value = true
}
</script>

<template>
  <i v-if="src && !failed" class="pic" :class="{ ok: loaded, wide }">
    <img class="pic-back" :src="src" alt="" aria-hidden="true" loading="lazy" decoding="async">
    <img class="pic-front" :src="src" :alt="alt ?? ''" loading="lazy" decoding="async" @load="onLoad" @error="failed = true">
  </i>
</template>
