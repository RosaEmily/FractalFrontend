<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { LabelCore, MessageCore } from "@/shared/components";
import { useToastStore } from "@/shared/stores/useToastStore";
import ImageCropper from "./image-cropper.vue";
import ImageFieldDropzone from "./image-field/dropzone.vue";
import ImageFieldPreviewCard from "./image-field/preview-card.vue";
import { useImageCrop } from "@/shared/composables/useImageCrop";
import { specAspect, specChips, type ImageSpec } from "@/shared/utils/image-spec";
import { formatLabels, formatSize } from "@/shared/utils/image-format";
import type { CropRect } from "@/shared/utils/image-source";

interface Props {
  label: string;
  hint?: string;
  /** Tamaño máximo en KB, según lo que valida el FormRequest de la API. */
  maxKb?: number;
  /** URL de la imagen ya guardada, al editar. */
  current?: string | null;
  accept?: string;
  /**
   * `avatar` muestra la vista previa en círculo y en pequeño: es para fotos de
   * persona, donde una imagen ancha no dice nada. `wide` es el default, para
   * banners y logos.
   */
  variant?: "wide" | "avatar";
  /** Iniciales del nombre, para el hueco del avatar cuando no hay foto. */
  fallbackText?: string;
  /**
   * Igual que `InputTextCore`/`SelectCore`: sin esto, un 422 del backend
   * sobre este campo (imagen obligatoria, URL inválida) no tenía dónde
   * mostrarse — el formulario "no hacía nada" al enviar sin decir por qué.
   */
  invalid?: boolean;
  messageError?: string | null;
  /**
   * Medidas EXACTAS de salida (px). Van las dos. La imagen se recorta y se
   * reduce hasta quedar justo así. Tiene prioridad sobre `ratio`.
   */
  width?: number;
  height?: number;
  /**
   * Proporción (ancho / alto, p. ej. 16 / 9). Con ella la imagen se recorta a
   * esa proporción y se queda con el tamaño que el usuario elija, entre
   * `minWidth` y `maxWidth`.
   */
  ratio?: number;
  /** Ancho mínimo de la imagen final en px (con `ratio`). Una menor se rechaza. */
  minWidth?: number;
  /** Ancho máximo de la imagen final en px (con `ratio`): una mayor se reduce. */
  maxWidth?: number;
  /**
   * Peso máximo del archivo ELEGIDO, en MB, cuando el campo recorta. La imagen
   * final sí debe caber en `maxKb`: se comprime sola.
   */
  maxInputMb?: number;
}

const props = withDefaults(defineProps<Props>(), {
  maxKb: 800,
  maxInputMb: 100,
  accept: "image/jpeg,image/png,image/webp",
  variant: "wide",
  invalid: false,
  messageError: null,
});

const emit = defineEmits<{
  (e: "select", file: File): void;
  (e: "clear"): void;
}>();

const isAvatar = computed(() => props.variant === "avatar");

/** Quita la selección para volver a la imagen guardada (o al hueco vacío). */
const onClear = () => {
  preview.value = null;
  meta.value = null;
  emit("clear");
};

const fileInput = ref<HTMLInputElement | null>(null);
const preview = ref<string | null>(null);

/** Medidas que pide el formulario. Sin ninguna, el campo no recorta. */
const spec = computed<ImageSpec>(() => ({
  width: props.width,
  height: props.height,
  ratio: props.ratio,
  minWidth: props.minWidth,
  maxWidth: props.maxWidth,
}));

const crop = useImageCrop(() => ({
  spec: spec.value,
  allowed: props.accept.split(","),
  maxKb: props.maxKb,
  maxInputMb: props.maxInputMb,
}));

/** Datos de la imagen elegida, para que quien edita vea qué va a guardar. */
const meta = ref<{ name: string; size: string; dims: string | null } | null>(null);

/** Formatos aceptados, en mayúsculas y sin repetir: «JPG · PNG · WEBP». */
const formats = computed(() => formatLabels(props.accept));

const hasImage = computed(() => !!(preview.value || props.current));

const chips = computed(() => specChips(spec.value));

const cropping = computed(() => specAspect(spec.value) !== null);

/** Muestra la imagen elegida y la entrega al formulario. */
const deliver = (file: File) => {
  if (preview.value) URL.revokeObjectURL(preview.value);
  preview.value = URL.createObjectURL(file);
  meta.value = { name: file.name, size: formatSize(file.size), dims: null };
  emit("select", file);
  readDimensions(file);
};

/** Medidas de la imagen ya procesada (pesa poco: se decodifica al instante). */
const readDimensions = async (file: File) => {
  if (file.type === "image/svg+xml") return;
  try {
    const bitmap = await createImageBitmap(file);
    if (meta.value?.name === file.name) {
      meta.value = { ...meta.value, dims: `${bitmap.width}×${bitmap.height} px` };
    }
    bitmap.close();
  } catch {
    /* sin medidas: se muestra solo nombre y peso */
  }
};

const validateAndEmit = async (file: File | undefined) => {
  if (!file || crop.busy.value) return;

  if (cropping.value) {
    const ready = await crop.start(file);
    if (ready) deliver(ready);
    return;
  }

  const toastStore = useToastStore();
  if (!props.accept.split(",").includes(file.type)) {
    toastStore.showToastError({ detail: "Formato de imagen no permitido." });
    return;
  }
  if (file.size > props.maxKb * 1024) {
    toastStore.showToastError({
      detail: `La imagen no debe superar los ${props.maxKb} KB.`,
    });
    return;
  }
  deliver(file);
};

const onCropConfirm = async (rect: CropRect) => {
  const file = await crop.confirm(rect);
  if (file) deliver(file);
};

const onChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  validateAndEmit(target.files?.[0]);
  // Permite reintentar con el mismo archivo tras un error.
  target.value = "";
};

onBeforeUnmount(() => {
  if (preview.value) URL.revokeObjectURL(preview.value);
});
</script>

<template>
  <div>
    <LabelCore :text="label" />

    <ImageCropper
      v-if="crop.pending.value"
      :key="crop.pending.value.image.proxyUrl"
      :image="crop.pending.value.image"
      :aspect="crop.pending.value.plan.aspect"
      :min-crop-width="crop.pending.value.plan.minCropWidth"
      :describe-output="crop.describeOutput"
      :chips="chips"
      :enlarges="crop.enlarges"
      :busy="crop.busy.value"
      rotatable
      @rotate="crop.rotate"
      @confirm="onCropConfirm"
      @cancel="crop.cancel"
    />

    <!--
      Mismo patrón que Polaris, Visa o eBay: sin imagen, una zona para soltar o
      elegir (toda ella es clicable); con imagen, una tarjeta con la miniatura
      y las acciones «Reemplazar» y «Quitar». Ambas aceptan archivos arrastrados.
    -->
    <ImageFieldDropzone
      v-else-if="!hasImage && !isAvatar"
      :label="label"
      :invalid="props.invalid"
      :cropping="cropping"
      :busy="crop.busy.value"
      :formats="formats"
      :max-kb="maxKb"
      :chips="chips"
      :hint="hint"
      @pick="fileInput?.click()"
      @drop="validateAndEmit"
    />

    <ImageFieldPreviewCard
      v-else
      :preview="preview"
      :current="current"
      :is-avatar="isAvatar"
      :fallback-text="fallbackText"
      :meta="meta"
      :hint="hint"
      :invalid="props.invalid"
      :busy="crop.busy.value"
      :cropping="cropping"
      :formats="formats"
      :max-kb="maxKb"
      :chips="chips"
      @pick="fileInput?.click()"
      @clear="onClear"
      @drop="validateAndEmit"
    />

    <input
      ref="fileInput"
      type="file"
      :accept="accept"
      class="hidden"
      @change="onChange"
    />

    <MessageCore
      v-if="props.invalid && props.messageError"
      :text="props.messageError"
      severity="error"
      variant="simple"
    />
  </div>
</template>
