<script setup lang="ts">
/**
 * Cómo quedará el certificado con lo que hay en el formulario, sin guardar:
 * cada cambio de plantilla, fecha o curso vuelve a pedir el PDF a la API.
 */
import { computed, onBeforeUnmount, ref, watch } from "vue";
import TemplatePreviewFrame from "../../templates/components/template-preview-frame.vue";
import apiFractal from "@/shared/helpers/axios/api-fractal";
import { useDebouncedCall } from "@/shared/composables/useDebouncedCall";

const props = defineProps<{
  /** Certificado ya emitido (al actualizar). */
  certificateId?: string | null;
  /** Matrícula elegida (al emitir). */
  enrollmentCourseId?: number | null;
  templateId?: number | null;
  issuedDate?: string | null;
}>();

const ready = computed(() => Boolean(props.templateId && (props.certificateId || props.enrollmentCourseId)));

const url = ref<string | null>(null);
const loading = ref(false);
const failed = ref(false);

let sequence = 0;

const release = () => {
  if (url.value) URL.revokeObjectURL(url.value);
  url.value = null;
};

const load = async () => {
  const current = ++sequence;
  const path = props.certificateId
    ? `certification/certificates/${encodeURIComponent(props.certificateId)}/preview`
    : "certification/certificates/preview";
  try {
    const blob = await apiFractal.postFile(
      path,
      {
        certificate_template_id: props.templateId,
        issued_date: props.issuedDate,
        enrollment_course_id: props.certificateId ? undefined : props.enrollmentCourseId,
      },
      { timeout: 60000, background: true },
    );
    if (current !== sequence) return;
    release();
    url.value = URL.createObjectURL(blob);
    failed.value = false;
  } catch {
    if (current !== sequence) return;
    // Un PDF anterior haría creer que así queda lo recién elegido.
    release();
    failed.value = true;
  } finally {
    if (current === sequence) loading.value = false;
  }
};

const debounced = useDebouncedCall(load, 700);

const retry = () => {
  failed.value = false;
  loading.value = true;
  void load();
};

watch(
  () => [props.certificateId, props.enrollmentCourseId, props.templateId, props.issuedDate],
  () => {
    sequence++;
    failed.value = false;
    loading.value = ready.value;
    if (ready.value) return debounced.schedule();
    debounced.cancel();
    release();
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  sequence++;
  release();
});
</script>

<template>
  <!-- El ancho sale del alto libre: la hoja entra completa sobre la barra de botones. -->
  <div
    class="mx-auto flex min-w-0 flex-col gap-2 xl:sticky xl:top-4"
    :style="{ width: 'min(100%, max(20rem, calc((100vh - 21rem) * 1.4142)))' }"
  >
    <span class="text-adm-sm font-semibold text-secondary-900">Así se verá</span>
    <TemplatePreviewFrame v-if="ready" :url="url" :loading="loading" :failed="failed" />
    <div
      v-else
      class="grid aspect-[1.4142/1] w-full place-items-center rounded-md border border-dashed border-control-border bg-secondary-50 p-6 text-center text-adm-sm text-secondary-500"
    >
      {{ certificateId ? "Elige la plantilla para ver el certificado." : "Elige el curso y la plantilla para ver el certificado." }}
    </div>
    <button
      v-if="failed"
      type="button"
      class="cursor-pointer self-center text-adm-sm font-semibold text-primary-600 underline"
      @click="retry"
    >
      Reintentar
    </button>
    <p v-if="!certificateId" class="text-adm-xs text-secondary-400">
      El código y el QR definitivos se generan al emitir.
    </p>
  </div>
</template>
