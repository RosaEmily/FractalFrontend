<script setup lang="ts">
/** El certificado emitido, para verlo antes de descargarlo. */
import { onBeforeUnmount, ref, watch } from "vue";
import { ButtonCore, ModalCore } from "@/shared/components";
import TemplatePreviewFrame from "../../templates/components/template-preview-frame.vue";
import apiFractal from "@/shared/helpers/axios/api-fractal";
import { saveBlob } from "@/shared/utils/download";

const props = defineProps<{ certificateId: number | string | null }>();
const visible = defineModel<boolean>({ default: false });

const url = ref<string | null>(null);
const loading = ref(false);
const failed = ref(false);
/* El mismo PDF que se ve es el que se descarga: no se pide dos veces. */
let file: { blob: Blob; filename: string | null } | null = null;
let sequence = 0;

const release = () => {
  sequence++;
  file = null;
  if (url.value) URL.revokeObjectURL(url.value);
  url.value = null;
};

const load = async () => {
  release();
  const current = sequence;
  failed.value = false;
  loading.value = true;
  try {
    const result = await apiFractal.getFile(
      `certification/certificates/${encodeURIComponent(String(props.certificateId))}/pdf`,
      { timeout: 60000, background: true },
    );
    if (current !== sequence) return;
    file = result;
    url.value = URL.createObjectURL(result.blob);
  } catch {
    if (current === sequence) failed.value = true;
  } finally {
    if (current === sequence) loading.value = false;
  }
};

const save = () => {
  if (file) saveBlob(file.blob, file.filename ?? "certificado.pdf");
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
    header="Certificado"
    modal
    dismissable-mask
    :draggable="false"
    :style="{ width: '64rem', maxWidth: '95vw' }"
  >
    <div class="mx-auto" :style="{ width: 'min(100%, calc((100vh - 21rem) * 1.4142))' }">
      <TemplatePreviewFrame :url="url" :loading="loading" :failed="failed" />
    </div>
    <template #footer>
      <ButtonCore class="!w-auto" severity="secondary" outlined label="Cerrar" @click="visible = false" />
      <ButtonCore class="!w-auto" label="Descargar PDF" :disabled="!url" @click="save" />
    </template>
  </ModalCore>
</template>
