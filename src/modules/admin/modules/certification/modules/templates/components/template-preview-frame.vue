<script setup lang="ts">
/**
 * Marco de la vista previa con zoom: el PDF se dibuja ajustado al marco, y al
 * ampliar el marco crece el documento. Con zoom se desplaza arrastrando o con
 * la rueda; Ctrl + rueda ajusta el zoom.
 */
import { computed, ref } from "vue";
import { mdiFitToScreenOutline, mdiMagnifyMinusOutline, mdiMagnifyPlusOutline } from "@mdi/js";

defineProps<{ url: string | null; loading?: boolean; failed?: boolean }>();

const STEPS = [100, 125, 150, 200, 250, 300];
const zoom = ref(100);
const viewport = ref<HTMLElement | null>(null);

const index = computed(() => STEPS.indexOf(zoom.value));
const canOut = computed(() => zoom.value > (STEPS[0] ?? 100));
const canIn = computed(() => zoom.value < (STEPS[STEPS.length - 1] ?? 100));

const step = (delta: 1 | -1) => {
  const next = STEPS[Math.min(STEPS.length - 1, Math.max(0, index.value + delta))];
  zoom.value = next ?? 100;
};
const reset = () => {
  zoom.value = 100;
  viewport.value?.scrollTo({ left: 0, top: 0 });
};

const onWheel = (event: WheelEvent) => {
  if (!event.ctrlKey) return;
  event.preventDefault();
  step(event.deltaY < 0 ? 1 : -1);
};

let drag: { x: number; y: number; left: number; top: number } | null = null;
const dragging = ref(false);
const down = (event: PointerEvent) => {
  if (zoom.value === 100 || !viewport.value) return;
  drag = { x: event.clientX, y: event.clientY, left: viewport.value.scrollLeft, top: viewport.value.scrollTop };
  dragging.value = true;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
};
const move = (event: PointerEvent) => {
  if (!drag || !viewport.value) return;
  viewport.value.scrollLeft = drag.left - (event.clientX - drag.x);
  viewport.value.scrollTop = drag.top - (event.clientY - drag.y);
};
const up = () => {
  drag = null;
  dragging.value = false;
};
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex items-center justify-end gap-1">
      <button
        type="button"
        class="grid size-8 cursor-pointer place-items-center rounded-md border border-control-border bg-white text-secondary-700 hover:bg-secondary-50 disabled:cursor-default disabled:opacity-40"
        :disabled="!canOut"
        aria-label="Alejar"
        v-tooltip.top="'Alejar'"
        @click="step(-1)"
      >
        <svg viewBox="0 0 24 24" class="size-5 fill-current" aria-hidden="true"><path :d="mdiMagnifyMinusOutline" /></svg>
      </button>
      <span class="w-12 text-center font-mono text-adm-sm text-secondary-600">{{ zoom }}%</span>
      <button
        type="button"
        class="grid size-8 cursor-pointer place-items-center rounded-md border border-control-border bg-white text-secondary-700 hover:bg-secondary-50 disabled:cursor-default disabled:opacity-40"
        :disabled="!canIn"
        aria-label="Acercar"
        v-tooltip.top="'Acercar'"
        @click="step(1)"
      >
        <svg viewBox="0 0 24 24" class="size-5 fill-current" aria-hidden="true"><path :d="mdiMagnifyPlusOutline" /></svg>
      </button>
      <button
        type="button"
        class="grid size-8 cursor-pointer place-items-center rounded-md border border-control-border bg-white text-secondary-700 hover:bg-secondary-50 disabled:cursor-default disabled:opacity-40"
        :disabled="zoom === 100"
        aria-label="Ajustar al marco"
        v-tooltip.top="'Ajustar al marco'"
        @click="reset"
      >
        <svg viewBox="0 0 24 24" class="size-5 fill-current" aria-hidden="true"><path :d="mdiFitToScreenOutline" /></svg>
      </button>
    </div>

    <div class="relative">
    <div
      ref="viewport"
      class="aspect-[1.4142/1] w-full overflow-auto rounded-md border border-control-border bg-secondary-50"
      @wheel="onWheel"
    >
      <div class="relative aspect-[1.4142/1]" :style="{ width: `${zoom}%` }">
        <iframe
          v-if="url"
          :src="`${url}#toolbar=0&navpanes=0&scrollbar=0&view=Fit`"
          title="Vista previa del certificado"
          class="absolute inset-0 h-full w-full border-0"
        />
        <!-- Captura el arrastre y la rueda: el visor del PDF no debe quedarse con ellos. -->
        <div
          class="absolute inset-0"
          :class="zoom === 100 ? '' : dragging ? 'cursor-grabbing' : 'cursor-grab'"
          @pointerdown="down"
          @pointermove="move"
          @pointerup="up"
          @pointercancel="up"
        />
      </div>
    </div>
    <p
      v-if="failed && !loading"
      class="pointer-events-none absolute inset-0 flex items-center justify-center text-adm-sm text-danger"
    >
      No se pudo generar la vista previa.
    </p>
    <Transition name="preview-fade">
      <div
        v-if="loading"
        role="status"
        class="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden rounded-md border border-control-border bg-primary-50"
      >
        <div class="preview-sweep absolute inset-0" aria-hidden="true" />
        <div class="relative flex h-full w-full flex-col items-center justify-center gap-4">
          <svg viewBox="0 0 48 52" class="h-2/5 w-auto fill-none text-primary-600" aria-hidden="true">
            <path class="opacity-20" d="M24 2 45 14v24L24 50 3 38V14Z" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round" />
            <path class="preview-trace" d="M24 2 45 14v24L24 50 3 38V14Z" pathLength="100" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" />
            <path class="preview-core fill-current" d="m24 17 8 4.5v9L24 35l-8-4.5v-9Z" />
          </svg>
          <span class="text-adm-base font-semibold text-secondary-700">Preparando el certificado…</span>
        </div>
      </div>
    </Transition>
    </div>
  </div>
</template>

<style scoped src="./template-preview-frame.css"></style>
