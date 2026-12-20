<script setup lang="ts">
/**
 * Correo que recibirá el consumidor, renderizado por la API con la misma
 * plantilla del envío. No guarda ni envía nada.
 */
import { onMounted, ref, watch } from "vue";
import { ButtonCore } from "@/shared/components";
import { safeRequest } from "@/shared/utils/request";
import complaintService from "../services/complaint.service";
import type { ComplaintPreviewDTO, ComplaintRespondBodyDTO } from "../dto/complaint.dto";

const props = defineProps<{
  complaintId: number;
  /** Lo que se enviaría; `null` mientras todavía no se puede previsualizar. */
  body: ComplaintRespondBodyDTO | null;
  /** Carga la vista previa al abrir (cuando no hay nada que escribir antes). */
  auto?: boolean;
  emptyHint: string;
}>();

const preview = ref<ComplaintPreviewDTO | null>(null);
const loading = ref(false);
const failed = ref(false);
// La vista previa deja de ser fiel en cuanto cambia lo que se enviaría.
const stale = ref(false);

let request = 0;

const load = async () => {
  if (!props.body || loading.value) return;
  const current = ++request;
  loading.value = true;
  failed.value = false;
  const { data, error } = await safeRequest(() => complaintService.preview(props.complaintId, props.body!));
  // Si mientras tanto se abrió otra hoja, esta respuesta ya no corresponde.
  if (current !== request) return;
  loading.value = false;
  if (error || !data) {
    failed.value = true;
    return;
  }
  preview.value = data;
  stale.value = false;
};

watch(() => props.body?.response, () => {
  if (preview.value) stale.value = true;
});
watch(() => props.complaintId, () => {
  request++;
  loading.value = false;
  preview.value = null;
  stale.value = false;
  failed.value = false;
  if (props.auto) load();
});
onMounted(() => {
  if (props.auto) load();
});
</script>

<template>
  <section class="flex flex-col gap-3">
    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line">
      <h3 class="text-adm-sm font-semibold text-secondary-900">Así lo verá el consumidor</h3>
      <ButtonCore
        class="!w-auto"
        severity="secondary"
        outlined
        :label="preview ? 'Actualizar vista previa' : 'Ver vista previa del correo'"
        :disabled="!body"
        :loading="loading"
        @click="load"
      />
    </div>

    <p v-if="!preview && !loading && !failed" class="text-adm-sm text-secondary-400">
      {{ body ? "Pulsa el botón para ver el correo." : emptyHint }}
    </p>
    <p v-if="failed" class="text-adm-sm text-danger-DEFAULT">No pudimos generar la vista previa. Inténtalo de nuevo.</p>
    <div v-if="loading && !preview" class="h-[30rem] rounded-adm-md bg-admin-bg animate-pulse" aria-busy="true" />

    <template v-if="preview">
      <p v-if="stale" class="text-adm-sm text-warning-DEFAULT">Cambiaste el texto: actualiza la vista previa para ver el correo final.</p>
      <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-adm-base">
        <dt class="text-secondary-400">Para</dt>
        <dd class="text-secondary-900 break-all">{{ preview.to }}</dd>
        <dt class="text-secondary-400">Asunto</dt>
        <dd class="text-secondary-900 font-medium">{{ preview.subject }}</dd>
      </dl>
      <!-- Sin scripts ni acceso al panel: el HTML del correo se aísla por completo. -->
      <iframe
        title="Vista previa del correo"
        sandbox=""
        referrerpolicy="no-referrer"
        :srcdoc="preview.html"
        class="w-full h-[30rem] rounded-adm-md border border-line bg-white"
        :class="stale && 'opacity-50'"
      />
    </template>
  </section>
</template>
