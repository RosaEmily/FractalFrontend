<script setup lang="ts">
import { ref } from "vue";
import { mdiImagePlusOutline, mdiTrayArrowUp } from "@mdi/js";
import { HeroCore } from "@/shared/components";

/** Zona para soltar o elegir una imagen cuando el campo está vacío. */
defineProps<{
  label: string;
  invalid: boolean;
  /** ¿El campo recorta? Cambia el texto de ayuda. */
  cropping: boolean;
  busy: boolean;
  formats: string;
  maxKb: number;
  chips: string[];
  hint?: string;
}>();

const emit = defineEmits<{
  (e: "pick"): void;
  (e: "drop", file: File | undefined): void;
}>();

const dragging = ref(false);

const onDrop = (event: DragEvent) => {
  dragging.value = false;
  emit("drop", event.dataTransfer?.files?.[0]);
};
</script>

<template>
  <div
    role="button"
    tabindex="0"
    :aria-label="`${label}: elegir o arrastrar una imagen`"
    class="group flex cursor-pointer flex-col items-center gap-3 rounded-adm-md border-2 border-dashed px-6 py-8 text-center transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
    :class="
      dragging
        ? 'border-solid border-primary-500 bg-primary-500/5 ring-4 ring-primary-500/15'
        : invalid
          ? 'border-danger-DEFAULT bg-admin-bg'
          : 'border-line bg-admin-bg hover:border-primary-300 hover:bg-surface-paper'
    "
    @click="emit('pick')"
    @keydown.enter.prevent="emit('pick')"
    @keydown.space.prevent="emit('pick')"
    @dragover.prevent="dragging = true"
    @dragleave.prevent="dragging = false"
    @drop.prevent="onDrop"
  >
    <span
      class="grid size-14 place-items-center rounded-pill bg-primary-500/10 text-primary-500 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-105"
      :class="dragging && '-translate-y-1.5 scale-110'"
    >
      <HeroCore
        :path="dragging ? mdiTrayArrowUp : mdiImagePlusOutline"
        class="size-7"
      />
    </span>

    <div class="flex flex-col gap-0.5">
      <span class="text-adm-base font-semibold text-secondary-900">
        {{ dragging ? "Suelta la imagen para subirla" : "Arrastra una imagen aquí" }}
      </span>
      <span class="text-adm-sm text-secondary-500">
        o
        <span class="font-semibold text-primary-600 underline-offset-2 group-hover:underline">
          búscala en tu equipo
        </span>
      </span>
    </div>

    <!-- Lo que el campo acepta, de un vistazo. Si recorta, esto reemplaza al texto largo. -->
    <div class="flex flex-wrap items-center justify-center gap-1.5">
      <template v-if="cropping">
        <span class="rounded-pill bg-surface-paper px-2.5 py-0.5 font-mono text-adm-sm text-secondary-500 ring-1 ring-line">
          {{ formats }}
        </span>
        <span class="rounded-pill bg-surface-paper px-2.5 py-0.5 font-mono text-adm-sm text-secondary-500 ring-1 ring-line">
          hasta {{ maxKb }} KB
        </span>
        <span
          v-for="chip in chips"
          :key="chip"
          class="rounded-pill bg-primary-500/10 px-2.5 py-0.5 font-mono text-adm-sm font-medium text-primary-600"
        >
          {{ chip }}
        </span>
      </template>
      <span v-else-if="hint" class="max-w-xl text-adm-sm text-secondary-400">
        {{ hint }}
      </span>
    </div>
    <span v-if="cropping" class="text-adm-sm text-secondary-400">
      Se recorta y ajusta sola: no hace falta preparar la imagen.
    </span>

    <span
      v-if="busy"
      class="text-adm-sm font-medium text-primary-600"
      role="status"
    >
      Procesando…
    </span>
  </div>
</template>
