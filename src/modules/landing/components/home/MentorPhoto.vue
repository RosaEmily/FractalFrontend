<script setup lang="ts">
/** Foto del docente: llena el hueco sin recortar de más; debajo siguen las iniciales si no hay o si falla. */
import { ref, watch } from 'vue'

const props = defineProps<{ src?: string | null; alt?: string }>()

const size = ref<{ '--r': number; '--nw': string }>()
const failed = ref(false)
watch(() => props.src, () => { size.value = undefined; failed.value = false })

function onLoad(event: Event) {
  const img = event.target as HTMLImageElement
  if (!img.naturalWidth) { failed.value = true; return }
  size.value = { '--r': img.naturalWidth / img.naturalHeight, '--nw': `${img.naturalWidth}px` }
}
</script>

<template>
  <span v-if="src && !failed" class="doc-pic" :class="{ ok: size }" :style="size">
    <img class="doc-back" :src="src" alt="" aria-hidden="true" loading="lazy" decoding="async">
    <img class="doc-front" :src="src" :alt="alt ?? ''" loading="lazy" decoding="async" @load="onLoad" @error="failed = true">
  </span>
</template>
