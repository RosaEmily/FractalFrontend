<script setup lang="ts">
/** Marcar la hoja "en proceso": avisa al consumidor por correo, que se ve antes de confirmar. */
import ComplaintMailPreview from "./complaint-mail-preview.vue";
import type { Complaint } from "../models/complaint.model";

const IN_PROGRESS_BODY = { state: "in_progress" as const };

const props = defineProps<{ complaint: Complaint }>();
</script>

<template>
  <div class="flex flex-col gap-5">
    <div class="rounded-adm-md bg-admin-bg p-3 text-adm-base text-secondary-900">
      Le avisamos a <strong>{{ props.complaint.email }}</strong> que ya estamos revisando su hoja. Aún podrás responderla después.
    </div>
    <ComplaintMailPreview
      :complaint-id="props.complaint.id"
      :body="IN_PROGRESS_BODY"
      auto
      empty-hint=""
    />
  </div>
</template>
