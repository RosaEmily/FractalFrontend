<script setup lang="ts">
/**
 * Hoja de reclamación completa y su respuesta.
 *
 * Lo que escribió el consumidor es de solo lectura (es un registro legal). Lo
 * único que se hace acá es pasar la hoja a "en proceso" o responderla; la
 * respuesta se envía por correo al consumidor y la hoja ya no se vuelve a tocar.
 */
import { computed, ref, watch } from "vue";
import { ButtonCore, ModalCore } from "@/shared/components";
import ModeToggle from "@/modules/admin/components/ui/mode-toggle.vue";
import ComplaintDataView from "./complaint-data-view.vue";
import ComplaintReplyPanel from "./complaint-reply-panel.vue";
import ComplaintProgressPanel from "./complaint-progress-panel.vue";
import { useUserStore } from "@/modules/admin/stores/useUserStore";
import { safeRequest } from "@/shared/utils/request";
import { useToastStore } from "@/shared/stores/useToastStore";
import { useConfirmStore } from "@/shared/stores/useConfirmStore";
import complaintService from "../services/complaint.service";
import { COMPLAINT_RESPONSE_MIN } from "../constants/complaint.constant";
import type { Complaint } from "../models/complaint.model";

const props = defineProps<{ complaint: Complaint | null; loading?: boolean }>();
const emit = defineEmits<{ saved: [] }>();
const visible = defineModel<boolean>({ default: false });

const toast = useToastStore();
const confirmStore = useConfirmStore();
const TAB = { data: "data", progress: "progress", reply: "reply" } as const;
const tab = ref<string>(TAB.data);
const response = ref("");
// Responder es un permiso aparte de ver las hojas.
const canRespond = computed(() => useUserStore().can("COMPLAINTS_RESPOND"));
const saving = ref(false);
const error = ref<string | null>(null);

// Cada hoja que se abre parte limpia.
watch(() => props.complaint?.id, () => {
  response.value = "";
  error.value = null;
  tab.value = TAB.data;
});

const isAnswered = computed(() => props.complaint?.state === "answered");
const canReply = computed(() => !isAnswered.value && canRespond.value);
const isPending = computed(() => props.complaint?.state === "pending");
// "Marcar en proceso" solo existe mientras la hoja está pendiente.
const tabs = computed(() => [
  { value: TAB.data, label: "Datos de la hoja" },
  ...(isPending.value ? [{ value: TAB.progress, label: "Marcar en proceso" }] : []),
  { value: TAB.reply, label: "Responder" },
]);

const send = async (state: "in_progress" | "answered") => {
  const c = props.complaint;
  if (!c || saving.value) return;

  const text = response.value.trim();
  if (state === "answered" && text.length < COMPLAINT_RESPONSE_MIN) {
    error.value = `Escribe la respuesta para el consumidor (mínimo ${COMPLAINT_RESPONSE_MIN} caracteres).`;
    return;
  }

  error.value = null;
  // La respuesta se envía por correo y no se puede deshacer: pide confirmar.
  if (state === "answered") {
    confirmStore.confirmAction(
      "La respuesta se enviará por correo al consumidor y la hoja quedará cerrada. Esta acción no se puede deshacer. ¿Enviar?",
      () => submit(c.id, state, text),
      "Enviar respuesta",
    );
    return;
  }
  await submit(c.id, state, text);
};

const submit = async (id: number, state: "in_progress" | "answered", text: string) => {
  if (saving.value) return;
  saving.value = true;
  const { data, error: apiError } = await safeRequest(() =>
    complaintService.respond(id, state === "answered" ? { state, response: text } : { state }),
  );
  saving.value = false;
  if (apiError) return;

  if (data?.mailSent === false) {
    toast.showToastWarning({
      summary: "Guardado, pero el correo no salió",
      detail: "El estado se actualizó, pero no pudimos avisar al consumidor por correo. Comunícate con la persona por otro medio.",
    });
  } else {
    toast.showToastSuccess({
      detail:
        state === "answered"
          ? "Respuesta enviada al consumidor."
          : "La hoja pasó a en proceso y avisamos al consumidor.",
    });
  }
  visible.value = false;
  emit("saved");
};
</script>

<template>
  <ModalCore
    v-model="visible"
    header="Hoja de reclamación"
    modal
    :style="{ width: '48rem', maxWidth: '95vw' }"
  >
    <div v-if="loading" class="flex flex-col gap-3" aria-busy="true" aria-label="Cargando la hoja">
      <div class="h-20 rounded-adm-lg bg-admin-bg animate-pulse" />
      <div v-for="n in 3" :key="n" class="h-14 rounded-adm-md bg-admin-bg animate-pulse" />
    </div>

    <div v-else-if="complaint" class="flex flex-col gap-5">
      <div v-if="canReply" class="w-fit max-w-full"><ModeToggle v-model="tab" :options="tabs" /></div>
      <ComplaintReplyPanel v-if="canReply && tab === TAB.reply" v-model="response" :complaint="complaint" :error="error" />
      <ComplaintProgressPanel v-else-if="canReply && isPending && tab === TAB.progress" :complaint="complaint" />
      <ComplaintDataView v-else :complaint="complaint" />
    </div>

    <template v-if="!loading && complaint && canReply" #footer>
      <ButtonCore
        v-if="tab === TAB.reply"
        class="!w-auto"
        label="Enviar respuesta"
        :loading="saving"
        @click="send('answered')"
      />
      <ButtonCore
        v-else-if="tab === TAB.progress"
        class="!w-auto"
        label="Marcar en proceso y avisar"
        :loading="saving"
        @click="send('in_progress')"
      />
      <template v-else>
        <ButtonCore
          v-if="isPending"
          class="!w-auto"
          severity="secondary"
          outlined
          label="Marcar en proceso"
          @click="tab = TAB.progress"
        />
        <ButtonCore class="!w-auto" label="Responder" @click="tab = TAB.reply" />
      </template>
    </template>
  </ModalCore>
</template>
