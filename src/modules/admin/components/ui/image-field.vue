<script setup lang="ts">
import { computed, ref } from "vue";
import { LabelCore, ImageCore, MessageCore } from "@/shared/components";
import { useToastStore } from "@/shared/stores/useToastStore";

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
  /** Ancho recomendado en px: por debajo se avisa (no se bloquea). */
  minWidth?: number;
  /** Proporción recomendada (ancho / alto, p. ej. 16 / 9): si difiere se avisa (no se bloquea). */
  ratio?: number;
}

const props = withDefaults(defineProps<Props>(), {
  maxKb: 800,
  accept: "image/jpeg,image/png,image/webp,image/svg+xml",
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
  warning.value = null;
  emit("clear");
};

const fileInput = ref<HTMLInputElement | null>(null);
const preview = ref<string | null>(null);
const dragging = ref<boolean>(false);
/** Aviso de medidas; la imagen se acepta igual. */
const warning = ref<string | null>(null);

/** Diferencia relativa de proporción que se tolera antes de avisar. */
const RATIO_TOLERANCE = 0.1;

const checkDimensions = (url: string) => {
  warning.value = null;
  if (!props.minWidth && !props.ratio) return;
  const img = new Image();
  img.onload = () => {
    const { naturalWidth: w, naturalHeight: h } = img;
    if (!w || !h) return;
    const notes: string[] = [];
    if (props.minWidth && w < props.minWidth) {
      notes.push(
        `mide ${w} px de ancho y se recomiendan al menos ${props.minWidth} px`,
      );
    }
    if (
      props.ratio &&
      Math.abs(w / h - props.ratio) / props.ratio > RATIO_TOLERANCE
    ) {
      notes.push(
        `su proporción (${w}×${h}) se aleja de la recomendada y podría verse recortada o con bordes`,
      );
    }
    if (notes.length)
      warning.value = `La imagen ${notes.join(" y ")}. Puedes usarla igual.`;
  };
  img.src = url;
};

const validateAndEmit = (file: File | undefined) => {
  if (!file) return;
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

  preview.value = URL.createObjectURL(file);
  checkDimensions(preview.value);
  emit("select", file);
};

const onChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  validateAndEmit(target.files?.[0]);
  // Permite reintentar con el mismo archivo tras un error.
  target.value = "";
};

const onDrop = (event: DragEvent) => {
  dragging.value = false;
  validateAndEmit(event.dataTransfer?.files?.[0]);
};
</script>

<template>
  <div>
    <LabelCore :text="label" />

    <div
      class="border-2 border-dashed rounded-adm-md px-6 py-5 flex flex-col items-center gap-2.5 bg-admin-bg transition-colors"
      :class="
        dragging
          ? 'border-primary-500'
          : props.invalid
            ? 'border-danger-DEFAULT'
            : 'border-line'
      "
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <!--
        `ImageCore` con `preview`: la vista previa del recuadro es pequeña y no
        deja comprobar lo que se está subiendo (si el texto de un banner se lee,
        si la foto está recortada). Con `preview` el clic la abre a tamaño
        completo con zoom, sin sacar al usuario del formulario.
      -->

      <!-- Foto de persona: círculo, y con iniciales cuando aún no hay imagen. -->
      <template v-if="isAvatar">
        <ImageCore
          v-if="preview || current"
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
        v-else-if="preview || current"
        :src="preview ?? current ?? ''"
        preview
        image-class="max-h-24 object-contain"
        class="cursor-zoom-in"
      />

      <span class="text-adm-base text-secondary-900 font-semibold">
        {{ isAvatar ? "Arrastra la foto aquí" : "Arrastra una imagen aquí" }}
      </span>
      <span class="text-adm-sm text-secondary-400">o</span>

      <div class="flex items-center gap-2">
        <button
          type="button"
          class="px-4 py-2 bg-secondary-900 text-white border-none rounded-pill text-adm-sm font-semibold cursor-pointer"
          @click="fileInput?.click()"
        >
          Seleccionar archivo
        </button>
        <!-- Solo tras elegir una: quitar la que ya estaba guardada es otra
             operación (exige mandar el campo vacío al servidor). -->
        <button
          v-if="preview"
          type="button"
          class="px-3 py-2 text-adm-sm font-medium text-secondary-400 underline cursor-pointer hover:text-danger-DEFAULT"
          @click="onClear"
        >
          Quitar
        </button>
      </div>

      <span v-if="hint" class="text-adm-sm text-secondary-400">
        {{ hint }}
      </span>
    </div>

    <input
      ref="fileInput"
      type="file"
      :accept="accept"
      class="hidden"
      @change="onChange"
    />

    <p
      v-if="warning"
      class="mt-1.5 text-adm-sm text-amber-DEFAULT"
      role="status"
    >
      {{ warning }}
    </p>

    <MessageCore
      v-if="props.invalid && props.messageError"
      :text="props.messageError"
      severity="error"
      variant="simple"
    />
  </div>
</template>
