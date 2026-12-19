<script setup lang="ts">
import { mdiMagnifyMinusOutline, mdiMagnifyPlusOutline } from "@mdi/js";
import { HeroCore } from "@/shared/components";
import type { CropRect } from "@/shared/utils/image-source";

defineProps<{
  image: { width: number; height: number };
  rect: CropRect | null;
  minCropWidth: number;
  maxCropWidth: number;
  sizeValue: number;
  loading: boolean;
  busy: boolean;
}>();

const emit = defineEmits<{
  (e: "size", width: number): void;
  (e: "nudge", direction: 1 | -1): void;
}>();
</script>

<template>
  <!-- Tamaño del recorte + datos de la imagen -->
  <div
    class="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-adm-md border border-line bg-surface-page px-3.5 py-2.5"
  >
    <div class="flex min-w-48 flex-1 items-center gap-2.5">
      <button
        type="button"
        class="inline-flex shrink-0 cursor-pointer text-secondary-500 transition-colors hover:text-primary-500 disabled:cursor-default disabled:opacity-40"
        v-tooltip.top="'Recorte más pequeño'"
        aria-label="Recorte más pequeño"
        :disabled="loading || busy"
        @click="emit('nudge', -1)"
      >
        <HeroCore :path="mdiMagnifyPlusOutline" class="size-5" />
      </button>
      <input
        type="range"
        class="image-cropper-range min-w-0 flex-1"
        aria-label="Tamaño del recorte"
        :min="minCropWidth"
        :max="maxCropWidth"
        :value="sizeValue"
        :disabled="loading || busy || maxCropWidth <= minCropWidth"
        @input="emit('size', Number(($event.target as HTMLInputElement).value))"
      />
      <button
        type="button"
        class="inline-flex shrink-0 cursor-pointer text-secondary-500 transition-colors hover:text-primary-500 disabled:cursor-default disabled:opacity-40"
        v-tooltip.top="'Recorte más grande'"
        aria-label="Recorte más grande"
        :disabled="loading || busy"
        @click="emit('nudge', 1)"
      >
        <HeroCore :path="mdiMagnifyMinusOutline" class="size-5" />
      </button>
    </div>
    <dl
      class="flex flex-wrap gap-x-4 gap-y-0.5 font-mono text-adm-xs text-secondary-500"
    >
      <div class="flex gap-1.5">
        <dt>Original</dt>
        <dd class="font-semibold text-secondary-900">
          {{ image.width }}×{{ image.height }} px
        </dd>
      </div>
      <div v-if="rect" class="flex gap-1.5">
        <dt>Recorte</dt>
        <dd class="font-semibold text-secondary-900">
          {{ rect.sw }}×{{ rect.sh }} px
        </dd>
      </div>
    </dl>
  </div>
</template>
