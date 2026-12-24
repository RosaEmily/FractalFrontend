<script setup lang="ts">
/**
 * Vista previa del certificado: pide a la API un PDF con datos de ejemplo y lo
 * muestra en el mismo diálogo. Con `templateId` usa el fondo y la firma
 * guardados; `design` permite probar un diseño que aún no se guarda.
 */
import { onBeforeUnmount, ref, watch } from "vue";
import { ModalCore } from "@/shared/components";
import TemplatePreviewFrame from "./template-preview-frame.vue";
import apiFractal from "@/shared/helpers/axios/api-fractal";

const props = defineProps<{
  templateId?: number | string | null;
  design?: string | null;
}>();
const visible = defineModel<boolean>({ default: false });

const url = ref<string | null>(null);
const loading = ref(false);
const failed = ref(false);

const release = () => {
  if (url.value) URL.revokeObjectURL(url.value);
  url.value = null;
};

const load = async () => {
  release();
  failed.value = false;
  loading.value = true;
  try {
    const path = props.templateId
      ? `certification/templates/${encodeURIComponent(String(props.templateId))}/preview`
      : "certification/templates/preview";
    const query = props.design ? `?design=${encodeURIComponent(props.design)}` : "";
    const { blob } = await apiFractal.getFile(path + query, {
      timeout: 60000,
      background: true,
    });
    url.value = URL.createObjectURL(blob);
  } catch {
    failed.value = true;
  } finally {
    loading.value = false;
  }
};

watch(visible, (open) => {
  if (open) void load();
  else release();
});

onBeforeUnmount(release);
</script>

<template>
  <ModalCore
    v-model="visible"
    header="Vista previa del certificado"
    modal
    dismissable-mask
    :draggable="false"
    :style="{ width: '64rem', maxWidth: '95vw' }"
  >
    <div class="mx-auto" :style="{ width: 'min(100%, calc((100vh - 17rem) * 1.4142))' }">
      <TemplatePreviewFrame :url="url" :loading="loading" :failed="failed" />
    </div>
    <p class="mt-2 text-adm-xs text-secondary-400">
      Datos de ejemplo. Los certificados reales llevan los datos del estudiante y su código QR de verificación.
    </p>
  </ModalCore>
</template>
