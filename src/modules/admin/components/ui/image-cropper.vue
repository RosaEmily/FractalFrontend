<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { mdiAlertCircleOutline, mdiCheckCircle, mdiCropFree, mdiRestore } from "@mdi/js";
import type Cropper from "cropperjs";
import { ButtonCore, HeroCore } from "@/shared/components";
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
}

const props = withDefaults(defineProps<Props>(), {
  busy: false,
  chips: () => [],
  enlarges: () => false,
});

const emit = defineEmits<{
  (e: "confirm", rect: CropRect): void;
  (e: "cancel"): void;
}>();

const host = ref<HTMLDivElement | null>(null);
const loading = ref(true);
const rect = ref<CropRect | null>(null);
let cropper: Cropper | null = null;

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

onBeforeUnmount(() => cropper?.destroy());

const confirm = () => {
  if (rect.value && !tooSmall.value) emit("confirm", rect.value);
};
</script>

<template>
  <div
    class="flex w-full flex-col gap-3 rounded-adm-md border border-line bg-surface-paper p-4 animate-adm-fade"
  >
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <span
          class="flex items-center gap-2 text-adm-base font-semibold text-secondary-900"
        >
          <HeroCore :path="mdiCropFree" class="size-4 text-primary-500" />
          Ajusta el recorte
        </span>
        <span class="text-adm-sm text-secondary-400">
          Arrastra el recuadro para moverlo y las esquinas para cambiar su tamaño.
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
      class="flex justify-center rounded-adm-md bg-secondary-900 p-3 [--theme-color:var(--color-primary-500)]"
    >
      <div
        ref="host"
        class="image-cropper-stage overflow-hidden rounded-adm-sm"
        :style="{
          aspectRatio: `${image.width} / ${image.height}`,
          width: `min(100%, 55rem, calc(58vh * ${image.width / image.height}))`,
        }"
      />
    </div>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <div v-if="!loading" class="flex flex-col gap-0.5" role="status">
        <p
          class="flex items-center gap-1.5 text-adm-sm font-semibold"
          :class="tooSmall ? 'text-danger-DEFAULT' : 'text-secondary-900'"
        >
          <HeroCore
            :path="tooSmall ? mdiAlertCircleOutline : mdiCheckCircle"
            class="size-4 shrink-0"
            :class="tooSmall ? 'text-danger-DEFAULT' : 'text-success-DEFAULT'"
          />
          {{ info }}
        </p>
        <p v-if="blurry" class="pl-5.5 text-adm-sm text-secondary-500">
          Se amplía para llegar a esa medida y puede verse menos nítida.
          Elige un recorte más chico del original si quieres más calidad.
        </p>
      </div>
      <span v-else />

      <div class="flex flex-wrap items-center justify-end gap-2.5">
        <button
          type="button"
          class="flex items-center gap-1 rounded-pill px-3 py-2 text-adm-sm font-medium text-secondary-500 cursor-pointer transition-colors hover:bg-surface-paper hover:text-secondary-900 disabled:opacity-50"
          :disabled="busy || loading"
          @click="reset"
        >
          <HeroCore :path="mdiRestore" class="size-4" />
          Restablecer
        </button>
        <ButtonCore
          class="!w-auto"
          severity="secondary"
          outlined
          label="Cancelar"
          :disabled="busy"
          @click="emit('cancel')"
        />
        <ButtonCore
          class="!w-auto"
          label="Listo"
          :loading="busy"
          :disabled="busy || loading || tooSmall || !rect"
          @click="confirm"
        />
      </div>
    </div>
  </div>
</template>

<style>
/* Esquinas del recuadro: círculos blancos con el acento del proyecto. Los
   elementos de cropperjs viven en el DOM normal, así que se estilan desde aquí. */
.image-cropper-stage cropper-handle[action$="-resize"] {
  width: 0.875rem;
  height: 0.875rem;
  border: 2px solid var(--color-primary-500);
  border-radius: 9999px;
  background-color: var(--color-white);
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.35);
}
</style>
