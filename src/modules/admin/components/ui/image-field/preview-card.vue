<script setup lang="ts">
import { computed, ref } from "vue";
import { mdiCheckCircle, mdiTrashCanOutline } from "@mdi/js";
import { HeroCore, ImageCore } from "@/shared/components";

/** Tarjeta con la miniatura (nueva o guardada) y las acciones Reemplazar / Quitar. */
const props = defineProps<{
  /** URL local de la imagen recién elegida. */
  preview: string | null;
  /** URL de la imagen ya guardada. */
  current?: string | null;
  isAvatar: boolean;
  fallbackText?: string;
  /** Datos de la imagen elegida. */
  meta: { name: string; size: string; dims: string | null } | null;
  hint?: string;
  invalid: boolean;
  busy: boolean;
  /** ¿El campo recorta? Muestra formatos, peso y medidas pedidas. */
  cropping: boolean;
  formats: string;
  maxKb: number;
  chips: string[];
}>();

const emit = defineEmits<{
  (e: "pick"): void;
  (e: "clear"): void;
  (e: "drop", file: File | undefined): void;
}>();

const dragging = ref(false);
const hasImage = computed(() => !!(props.preview || props.current));

const onDrop = (event: DragEvent) => {
  dragging.value = false;
  emit("drop", event.dataTransfer?.files?.[0]);
};
</script>

<template>
  <div
    class="flex flex-col items-center gap-4 rounded-adm-md border bg-admin-bg p-4 transition-all duration-200 sm:flex-row"
    :class="
      dragging
        ? 'border-primary-500 bg-primary-500/5 ring-4 ring-primary-500/15'
        : invalid
          ? 'border-danger-DEFAULT'
          : 'border-line'
    "
    @dragover.prevent="dragging = true"
    @dragleave.prevent="dragging = false"
    @drop.prevent="onDrop"
  >
    <!-- Miniatura: círculo para fotos de persona, recuadro para el resto. -->
    <div
      class="relative shrink-0 [&_.p-image]:block [&_.p-image-preview-mask]:!bg-secondary-900/45 [&_img]:block"
      :class="
        isAvatar
          ? '[&_.p-image-preview-mask]:rounded-pill'
          : '[&_.p-image-preview-mask]:rounded-adm-sm'
      "
    >
      <template v-if="isAvatar">
        <ImageCore
          v-if="hasImage"
          :src="preview ?? current ?? ''"
          preview
          image-class="size-23 rounded-pill object-cover"
          class="cursor-zoom-in"
        />
        <span
          v-else
          class="grid size-23 place-items-center rounded-pill bg-surface-cream font-display text-2xl font-bold text-secondary-400"
        >
          {{ fallbackText || "—" }}
        </span>
      </template>
      <ImageCore
        v-else
        :src="preview ?? current ?? ''"
        preview
        image-class="max-h-40 max-w-full object-contain"
        class="cursor-zoom-in overflow-hidden rounded-adm-sm bg-surface-paper shadow-sm ring-1 ring-line"
      />
      <span
        v-if="hasImage"
        class="absolute -top-2 -left-2 rounded-pill px-2 py-0.5 text-adm-sm font-semibold shadow-sm"
        :class="
          preview
            ? 'bg-primary-500 text-white'
            : 'bg-secondary-900 text-white'
        "
      >
        {{ preview ? "Nueva" : "Actual" }}
      </span>
    </div>

    <div
      class="flex w-full min-w-0 flex-col items-center gap-1.5 text-center sm:w-auto sm:flex-1 sm:items-start sm:text-left"
    >
      <span
        v-if="hasImage"
        class="flex items-center gap-1.5 text-adm-base font-semibold text-secondary-900"
      >
        <HeroCore
          v-if="preview"
          :path="mdiCheckCircle"
          class="size-4 text-success-DEFAULT"
        />
        {{
          preview
            ? "Lista para guardar"
            : isAvatar
              ? "Foto guardada"
              : "Imagen guardada"
        }}
      </span>
      <span v-else class="text-adm-base font-semibold text-secondary-900">
        Arrastra la foto aquí
      </span>

      <div
        v-if="meta && preview"
        class="flex w-full min-w-0 flex-col font-mono text-adm-sm text-secondary-500 sm:w-auto"
      >
        <span class="truncate" v-tooltip.top="meta.name">{{ meta.name }}</span>
        <span>{{ meta.dims ? `${meta.dims} · ` : "" }}{{ meta.size }}</span>
      </div>
      <span v-else-if="hasImage" class="text-adm-sm text-secondary-400">
        Elige otra para reemplazarla o déjala así para conservarla.
      </span>
      <span v-else-if="hint" class="max-w-xl text-adm-sm text-secondary-400">
        {{ hint }}
      </span>

      <div
        v-if="cropping"
        class="flex flex-wrap justify-center gap-1.5 sm:justify-start"
      >
        <span class="rounded-pill bg-surface-paper px-2.5 py-0.5 font-mono text-adm-sm text-secondary-500 ring-1 ring-line">
          {{ formats }} · hasta {{ maxKb }} KB
        </span>
        <span
          v-for="chip in chips"
          :key="chip"
          class="rounded-pill bg-primary-500/10 px-2.5 py-0.5 font-mono text-adm-sm font-medium text-primary-600"
        >
          {{ chip }}
        </span>
      </div>

      <div class="mt-1 flex items-center gap-1">
        <button
          type="button"
          class="px-4 py-2 bg-secondary-900 text-white border-none rounded-pill text-adm-sm font-semibold cursor-pointer transition-colors hover:bg-secondary-800 disabled:cursor-wait disabled:opacity-60"
          :disabled="busy"
          @click="emit('pick')"
        >
          {{
            busy
              ? "Procesando…"
              : hasImage
                ? "Reemplazar"
                : "Seleccionar archivo"
          }}
        </button>
        <!-- Solo tras elegir una: quitar la que ya estaba guardada es otra
             operación (exige mandar el campo vacío al servidor). -->
        <button
          v-if="preview"
          type="button"
          class="flex items-center gap-1 rounded-pill px-3 py-2 text-adm-sm font-medium text-secondary-500 cursor-pointer transition-colors hover:bg-danger-soft hover:text-danger-DEFAULT"
          @click="emit('clear')"
        >
          <HeroCore :path="mdiTrashCanOutline" class="size-4" />
          Quitar
        </button>
      </div>
    </div>
  </div>
</template>
