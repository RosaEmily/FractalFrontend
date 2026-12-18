<script setup lang="ts">
/**
 * Vista previa en vivo dentro del formulario: cada cambio (diseño, textos,
 * color o imágenes aún sin guardar) vuelve a pedir el PDF de ejemplo a la API,
 * con una pausa para no generar uno por cada tecla.
 */
import { onBeforeUnmount, ref, watch } from "vue";
import TemplatePreviewFrame from "./template-preview-frame.vue";
import apiFractal from "@/shared/helpers/axios/api-fractal";
import { useDebouncedCall } from "@/shared/composables/useDebouncedCall";

export interface PreviewSettings {
  design?: string | null;
  kicker?: string | null;
  signer_name?: string | null;
  signer_role?: string | null;
  city?: string | null;
  accent?: string | null;
}

const props = defineProps<{
  templateId?: number | string | null;
  settings: PreviewSettings;
  background?: File | null;
  signature?: File | null;
}>();

const DELAY_MS = 700;

const url = ref<string | null>(null);
const loading = ref(true);
const failed = ref(false);

let sequence = 0;

const body = (): FormData => {
  const form = new FormData();
  if (props.templateId) form.append("template_id", String(props.templateId));
  Object.entries(props.settings).forEach(([key, value]) => {
    if (value) form.append(key, value);
  });
  if (props.background) form.append("background_image", props.background);
  if (props.signature) form.append("signature_image", props.signature);
  return form;
};

const load = async () => {
  const current = ++sequence;
  loading.value = true;
  try {
    const blob = await apiFractal.postFile("certification/templates/preview", body(), {
      timeout: 60000,
      background: true,
      headers: { "Content-Type": "multipart/form-data" },
    });
    if (current !== sequence) return;
    if (url.value) URL.revokeObjectURL(url.value);
    url.value = URL.createObjectURL(blob);
    failed.value = false;
  } catch {
    if (current === sequence) failed.value = true;
  } finally {
    if (current === sequence) loading.value = false;
  }
};

const schedule = () => {
  loading.value = true;
  debounced.schedule();
};

const debounced = useDebouncedCall(load, DELAY_MS);

watch(
  () => [props.templateId, { ...props.settings }, props.background, props.signature],
  schedule,
  { deep: true, immediate: true },
);

onBeforeUnmount(() => {
  sequence++;
  if (url.value) URL.revokeObjectURL(url.value);
});
</script>

<template>
  <div class="flex flex-col gap-2">
    <TemplatePreviewFrame :url="url" :loading="loading" :failed="failed" />
    <p class="text-adm-xs text-secondary-400">
      Se actualiza sola al cambiar un dato. Usa datos de ejemplo; el certificado real lleva los del estudiante.
    </p>
  </div>
</template>
