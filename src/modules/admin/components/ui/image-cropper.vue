<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { mdiCropFree } from "@mdi/js";
import type Cropper from "cropperjs";
import { HeroCore } from "@/shared/components";
import ImageCropperActions from "./image-cropper-actions.vue";
import ImageCropperPreview from "./image-cropper-preview.vue";
import ImageCropperSizeBar from "./image-cropper-size-bar.vue";
import type { CropRect, LoadedImage } from "@/shared/utils/image-source";

interface Props {
  image: LoadedImage;
  /** Proporción fija del recuadro (ancho / alto). */
  aspect: number;
  /** Ancho mínimo (px del original) que puede tener el recorte. */
  minCropWidth: number;
  /** Texto con las medidas finales para un recorte de N px de ancho. */
  describeOutput: (cropWidth: number) => string;
  /** Medidas que pide el formulario, en trozos cortos («16:9», «840–1920 px de ancho»). */
  chips?: string[];
  /** ¿Un recorte de N px de ancho se amplía para llegar a la medida final? */
  enlarges?: (cropWidth: number) => boolean;
  busy?: boolean;
  /**
   * Dentro de un modal: sin tarjeta propia (el modal ya es el contenedor), con
   * la barra de acciones fija abajo para que Listo siempre esté a la vista.
   */
  embedded?: boolean;
  /** Vista previa en vivo del resultado (avatares: «circle»). */
  preview?: "circle" | "square";
  /** Muestra los botones de girar 90° (la imagen final sale girada). */
  rotatable?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  busy: false,
  chips: () => [],
  enlarges: () => false,
  embedded: false,
  preview: undefined,
  rotatable: false,
});

const emit = defineEmits<{
  (e: "confirm", rect: CropRect): void;
  (e: "cancel"): void;
  (e: "rotate", delta: 90 | -90): void;
}>();

const host = ref<HTMLDivElement | null>(null);
/** Avatar: el recuadro es un círculo y no hay datos técnicos que mostrar. */
const round = computed(() => props.preview === 'circle');
const loading = ref(true);
const rect = ref<CropRect | null>(null);
let cropper: Cropper | null = null;

/** Recorte más grande posible con la proporción pedida (px del original). */
const maxCropWidth = computed(() =>
  Math.floor(Math.min(props.image.width, props.image.height * props.aspect)),
);

/** Control de tamaño: más chico = más zoom sobre la foto; más grande = más encuadre. */
const sizeValue = computed(() => rect.value?.sw ?? props.minCropWidth);

const STEP_RATIO = 0.1;

/**
 * Cambia el tamaño del recuadro manteniéndolo centrado (como el control de
 * zoom de los recortadores de Google Fotos o LinkedIn) y dentro de la imagen.
 */
const setSize = (cropWidth: number) => {
  const selection = cropper?.getCropperSelection();
  const canvas = cropper?.getCropperCanvas();
  if (!selection || !canvas) return;

  const width = Math.min(
    maxCropWidth.value,
    Math.max(props.minCropWidth, cropWidth),
  );
  const k = factor();
  const w = width / k;
  const h = w / props.aspect;
  const box = canvas.getBoundingClientRect();
  const x = Math.min(
    Math.max(0, selection.x + selection.width / 2 - w / 2),
    Math.max(0, box.width - w),
  );
  const y = Math.min(
    Math.max(0, selection.y + selection.height / 2 - h / 2),
    Math.max(0, box.height - h),
  );
  selection.$change(x, y, w, h);
};

const nudge = (direction: 1 | -1) =>
  setSize(sizeValue.value * (1 + direction * STEP_RATIO));

/** Factor px de pantalla → px del archivo original. */
const factor = () => {
  const canvas = cropper?.getCropperCanvas();
  const width = canvas?.clientWidth || 1;
  return props.image.width / width;
};

const tooSmall = computed(
  () => !!rect.value && rect.value.sw < props.minCropWidth,
);

const info = computed(() => {
  if (!rect.value) return "";
  if (tooSmall.value) {
    return `El recorte es muy pequeño: se necesitan al menos ${props.minCropWidth} px. Agrándalo.`;
  }
  return `Salida: ${props.describeOutput(rect.value.sw)}`;
});

/** Aviso (no error) cuando el recorte se amplía y puede perder nitidez. */
const blurry = computed(
  () => !!rect.value && !tooSmall.value && props.enlarges(rect.value.sw),
);

/** Vista previa: la porción recortada de la imagen, a `PREVIEW_SIDE` rem de lado. */
const PREVIEW_SIDE = 5;
const previewStyle = computed(() => {
  if (!rect.value || !rect.value.sw) return {};
  const scale = PREVIEW_SIDE / rect.value.sw;
  return {
    backgroundImage: `url("${props.image.proxyUrl}")`,
    backgroundSize: `${props.image.width * scale}rem ${props.image.height * scale}rem`,
    backgroundPosition: `${-rect.value.sx * scale}rem ${-rect.value.sy * scale}rem`,
  };
});

/** Vuelve el recuadro a su posición y tamaño iniciales. */
const reset = () => {
  const selection = cropper?.getCropperSelection();
  if (!selection) return;
  selection.$reset();
  requestAnimationFrame(() =>
    updateRect(selection.x, selection.y, selection.width, selection.height),
  );
};

const updateRect = (x: number, y: number, width: number, height: number) => {
  const k = factor();
  const sx = Math.max(0, Math.round(x * k));
  const sy = Math.max(0, Math.round(y * k));
  const sw = Math.min(props.image.width - sx, Math.round(width * k));
  const sh = Math.min(props.image.height - sy, Math.round(height * k));
  rect.value = { sx, sy, sw, sh };
};

onMounted(async () => {
  // Se carga bajo demanda: el recortador pesa y casi nunca se usa.
  const { default: CropperJs } = await import("cropperjs");
  if (!host.value) return;

  const img = new Image();
  img.src = props.image.proxyUrl;
  img.alt = "";
  await img.decode();

  const maxCrop = Math.min(props.image.width, props.image.height * props.aspect);
  const coverage = Math.min(1, Math.max(0.85, props.minCropWidth / maxCrop + 0.001));

  const template =
    `<cropper-canvas style="width:100%;height:100%">` +
    `<cropper-image initial-center-size="contain"></cropper-image>` +
    `<cropper-shade></cropper-shade>` +
    `<cropper-selection aspect-ratio="${props.aspect}" initial-coverage="${coverage}" movable resizable keyboard outlined theme-color="var(--color-primary-500)">` +
    `<cropper-grid role="grid" bordered covered theme-color="rgba(255,255,255,0.4)"></cropper-grid>` +
    `<cropper-handle action="move" theme-color="rgba(255,255,255,0.12)"></cropper-handle>` +
    ["nw", "ne", "sw", "se"].map((d) => `<cropper-handle action="${d}-resize" theme-color="transparent"></cropper-handle>`).join("") +
    `</cropper-selection></cropper-canvas>`;

  cropper = new CropperJs(img, { container: host.value, template });
  const canvas = cropper.getCropperCanvas();
  const selection = cropper.getCropperSelection();
  if (!canvas || !selection) return;

  // La imagen llena el lienzo: el recorte nunca puede salir de ella.
  selection.addEventListener("change", (event) => {
    const { x, y, width, height } = (event as CustomEvent<{
      x: number;
      y: number;
      width: number;
      height: number;
    }>).detail;
    const box = canvas.getBoundingClientRect();
    if (x < -0.5 || y < -0.5 || x + width > box.width + 0.5 || y + height > box.height + 0.5) {
      event.preventDefault();
      return;
    }
    updateRect(x, y, width, height);
  });

  loading.value = false;
  await new Promise((resolve) => requestAnimationFrame(resolve));
  updateRect(selection.x, selection.y, selection.width, selection.height);
});

/** Rueda del mouse sobre el escenario: acerca o aleja el recuadro. */
const onWheel = (event: WheelEvent) => {
  if (loading.value || props.busy) return;
  event.preventDefault();
  nudge(event.deltaY < 0 ? -1 : 1);
};

onBeforeUnmount(() => cropper?.destroy());

const confirm = () => {
  if (rect.value && !tooSmall.value) emit("confirm", rect.value);
};

/** Para el footer del modal, que vive fuera de este componente. */
defineExpose({ confirm, reset, loading, rect, tooSmall, blurry, info });
</script>

<template>
  <div
    class="flex w-full flex-col gap-4 animate-adm-fade"
    :class="embedded ? '' : 'rounded-adm-md border border-line bg-surface-paper p-4'"
  >
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <span class="flex items-center gap-2 text-adm-base font-semibold text-secondary-900">
          <HeroCore :path="mdiCropFree" class="size-4 text-primary-500" />
          Ajusta el recorte
        </span>
        <span class="text-adm-sm text-secondary-400">
          {{ round ? "Arrastra para encuadrar y acerca con la rueda o el control." : "Arrastra el recuadro para moverlo y las esquinas para cambiar su tamaño." }}
        </span>
      </div>
      <div v-if="chips.length" class="flex flex-wrap gap-1.5">
        <span
          v-for="chip in chips"
          :key="chip"
          class="rounded-pill bg-primary-500/10 px-2.5 py-0.5 font-mono text-adm-sm font-medium text-primary-600"
        >
          {{ chip }}
        </span>
      </div>
    </div>

    <!--
      Escenario oscuro: la imagen se ve sobre un fondo neutro y el recuadro
      resalta. `--theme-color` lo hereda el shadow DOM de cropperjs.
    -->
    <div
      class="flex items-start gap-4"
      :class="preview ? 'flex-col sm:flex-row' : ''"
    >
    <div
      class="flex min-w-0 flex-1 justify-center self-stretch rounded-adm-md bg-secondary-900 p-3 [--theme-color:var(--color-primary-500)]"
    >
      <div
        ref="host"
        @wheel="onWheel"
        class="image-cropper-stage overflow-hidden rounded-adm-sm"
        :class="[embedded ? 'image-cropper-stage--embedded' : '', round ? 'image-cropper-stage--round' : '']"
        :style="{
          aspectRatio: `${image.width} / ${image.height}`,
          '--stage-ratio': image.width / image.height,
        }"
      />
    </div>

    <ImageCropperPreview v-if="preview" :shape="preview" :style-map="previewStyle" />
    </div>

    <ImageCropperSizeBar
      :image="image"
      :rect="rect"
      :min-crop-width="minCropWidth"
      :max-crop-width="maxCropWidth"
      :size-value="sizeValue"
      :loading="loading"
      :busy="busy"
      :rotatable="rotatable"
      :compact="round"
      @size="setSize"
      @nudge="nudge"
      @rotate="emit('rotate', $event)"
    />

    <!-- Embebido: las acciones y el estado los pinta el footer fijo del modal. -->
    <ImageCropperActions
      v-if="!embedded"
      :info="info"
      :loading="loading"
      :busy="busy"
      :too-small="tooSmall"
      :blurry="blurry"
      :has-rect="!!rect"
      @reset="reset"
      @cancel="emit('cancel')"
      @confirm="confirm"
    />
  </div>
</template>

<style src="./image-cropper.css"></style>
