<script setup lang="ts">
/** Redactar la respuesta y ver, antes de enviarla, el correo exacto que recibirá el consumidor. */
import { computed } from "vue";
import { TextAreaCore } from "@/shared/components";
import ComplaintMailPreview from "./complaint-mail-preview.vue";
import { COMPLAINT_RESPONSE_MAX as RESPONSE_MAX, COMPLAINT_RESPONSE_MIN as RESPONSE_MIN } from "../constants/complaint.constant";
import type { Complaint } from "../models/complaint.model";

const props = defineProps<{ complaint: Complaint; error?: string | null }>();
const response = defineModel<string>({ required: true });

const body = computed(() =>
  response.value.trim().length >= RESPONSE_MIN ? { state: "answered" as const, response: response.value.trim() } : null,
);
</script>

<template>
  <div class="flex flex-col gap-5">
    <div class="rounded-adm-md bg-admin-bg p-3 text-adm-base text-secondary-900">
      Se enviará a <strong>{{ props.complaint.email }}</strong> y la hoja quedará respondida y cerrada.
    </div>

    <TextAreaCore
      v-model="response"
      label="Tu respuesta"
      :rows="6"
      :maxlength="RESPONSE_MAX"
      :messages-info="`${response.length}/${RESPONSE_MAX} · mínimo ${RESPONSE_MIN} caracteres`"
      placeholder="Escribe la respuesta como se la dirías al consumidor."
      :invalid="!!error"
      :message-error="error ?? undefined"
    />

    <ComplaintMailPreview
      :complaint-id="props.complaint.id"
      :body="body"
      empty-hint="Escribe la respuesta para poder ver el correo."
    />
  </div>
</template>
