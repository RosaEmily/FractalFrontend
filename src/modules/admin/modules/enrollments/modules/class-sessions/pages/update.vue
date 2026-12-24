<script setup lang="ts">
import { useEditLoad } from "@/modules/admin/composables/useEditLoad";
import { ref } from "vue";
import Message from "primevue/message";
import { useRoute } from "vue-router";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import { InputTextCore } from "@/shared/components";
import SessionSlotFields from "@/modules/admin/components/ui/session-slot-fields.vue";
import ScheduleSelect from "@/modules/admin/components/ui/schedule-select.vue";
import classSessionService from "../services/class-session.service";
import { classSessionSchema } from "../utils/class-session-form";
import type { ClassSessionBodyDTO } from "../dto/class-session.dto";

const route = useRoute();
const identifier = ref<string>(String(route.params.id));

const initialValues = ref<ClassSessionBodyDTO>({
  schedule_id: null,
  session_date: null,
  start_time: null,
  end_time: null,
  name: null,
  topic: null,
  meet_link: null,
});

/** Contexto del horario guardado, para preseleccionar programa y curso. */
const offerId = ref<number | null>(null);
const offerCourseId = ref<number | null>(null);

const formSchema = classSessionSchema;

const scheduleStart = ref<string | null>(null);

/** Feriado en que cae la clase guardada, para avisar al administrador. */
const holiday = ref<string | null>(null);

const { loadingData, loadFailed, load } = useEditLoad(
  () => classSessionService.edit(identifier.value),
  (resp) => {
    offerId.value = resp.offerId;
    offerCourseId.value = resp.offerCourseId;
    holiday.value = resp.holiday;

    initialValues.value = {
      schedule_id: resp.scheduleId,
      // La fecha cruda: el picker no parsea la formateada del listado.
      session_date: resp.sessionDateRaw,
      start_time: resp.startTime,
      end_time: resp.endTime,
      name: resp.name,
      topic: resp.topic,
      meet_link: resp.meetLink,
    };
  },
);
</script>

<template>
  <CrudForm
    title="Actualizar clase"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="classSessions.list"
    :service="(body) => classSessionService.update(identifier, body)"
    :loading-data="loadingData"
    :load-failed="loadFailed"
    @retry="load"
    :skeleton-fields="7"
    submit-label="Actualizar"
  >
    <template #default="{ fields, errors }">
      <Message v-if="holiday" severity="warn" :closable="false">
        Esta clase cae en feriado ({{ holiday }}). Déjala así si se dicta ese
        día, o cambia la fecha para reprogramarla.
      </Message>

      <ScheduleSelect
        v-model="fields.schedule_id.value"
        :offer-id="offerId"
        :offer-course-id="offerCourseId"
        :invalid="!!errors.schedule_id"
        :message-error="errors.schedule_id"
        @schedule="scheduleStart = $event?.startTime ?? null"
      />

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <InputTextCore
          v-model="fields.name.value"
          label="Nombre de la clase"
          required
          hint-label="Ej: Sesión 1."
          :invalid="!!errors.name"
          :message-error="errors.name"
        />
        <SessionSlotFields
          v-model:date="fields.session_date.value"
          v-model:start="fields.start_time.value"
          v-model:end="fields.end_time.value"
          :fallback-start="scheduleStart"
          :errors="errors"
        />
      </div>

      <InputTextCore
        v-model="fields.topic.value"
        label="Tema"
        required
        :invalid="!!errors.topic"
        :message-error="errors.topic"
      />

      <InputTextCore
        v-model="fields.meet_link.value"
        label="Enlace de videollamada"
        hint-label="Meet, Zoom u otro."
        :invalid="!!errors.meet_link"
        :message-error="errors.meet_link"
      />
    </template>
  </CrudForm>
</template>