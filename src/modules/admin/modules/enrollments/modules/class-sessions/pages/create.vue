<script setup lang="ts">
import { ref } from "vue";
import { FilterMatchMode } from "@primevue/core";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import ModeToggle from "@/modules/admin/components/ui/mode-toggle.vue";
import CreateBulk from "./create-bulk.vue";
import { InputTextCore, DatePicketCore } from "@/shared/components";
import ScheduleSelect from "@/modules/admin/components/ui/schedule-select.vue";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import classSessionService from "../services/class-session.service";
import { classSessionSchema } from "../utils/class-session-form";
import type { ClassSessionBodyDTO } from "../dto/class-session.dto";
import {
  isDuplicateDate,
  nextSessionDate,
  nextSessionName,
} from "@/shared/utils/catalog-ux";

const initialValues = ref<ClassSessionBodyDTO>({
  schedule_id: null,
  session_date: null,
  start_time: null,
  end_time: null,
  name: null,
  topic: null,
  meet_link: null,
});

const formSchema = classSessionSchema;

/*
 * Individual / Masivo comparten la ruta `create`: son dos formularios distintos,
 * no dos estados del mismo, igual que en el diseño. Sin ruta propia, volver del
 * masivo no recarga ni pierde lo tipeado en el individual.
 */
const MODE_OPTIONS = [
  { value: "individual", label: "Una clase" },
  { value: "bulk", label: "Generar varias" },
];

const mode = ref<string>("individual");

/** Clases ya cargadas del horario elegido: base del nombre y la fecha propuestos. */
const existingNames = ref<string[]>([]);
const existingDates = ref<(string | null)[]>([]);

/*
 * Al elegir el horario se propone "Sesión N+1" y, si ya tiene clases, la fecha
 * una semana después de la última. Solo se rellena lo que sigue vacío.
 *
 * ⚠️ Sin clases previas no se propone fecha: `ScheduleSelect` emite solo el id
 * del horario y el día de la semana (`nextDateForDay`) no llega hasta acá.
 */
const latest = useLatestRequest();

const onScheduleChange = async (
  scheduleId: number | null,
  name: { value: string | null },
  date: { value: string | null },
) => {
  const isCurrent = latest.begin();
  existingNames.value = [];
  existingDates.value = [];
  if (!scheduleId) return;

  try {
    const sessions = await classSessionService.all({
      filters: {
        schedule_id: { value: scheduleId, matchMode: FilterMatchMode.EQUALS },
      },
    });
    if (!isCurrent()) return;
    existingNames.value = sessions.map((s) => s.name);
    existingDates.value = sessions.map((s) => s.sessionDateRaw);
  } catch {
    return;
  }

  if (!name.value) name.value = nextSessionName(existingNames.value);
  if (!date.value && existingDates.value.some(Boolean)) {
    date.value = nextSessionDate(existingDates.value, "");
  }
};
</script>

<template>
  <CreateBulk v-if="mode === 'bulk'" v-model:mode="mode" />

  <CrudForm
    v-else
    title="Programar clase"
    :schema="formSchema"
    :initialValues="initialValues"
    redirect="classSessions.list"
    :service="(body) => classSessionService.create(body)"
  >
    <template #default="{ fields, errors }">
      <ModeToggle v-model="mode" :options="MODE_OPTIONS" />

      <ScheduleSelect
        v-model="fields.schedule_id.value"
        :invalid="!!errors.schedule_id"
        :message-error="errors.schedule_id"
        @update:model-value="
          onScheduleChange($event, fields.name, fields.session_date)
        "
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
        <div>
          <DatePicketCore
            v-model="fields.session_date.value"
            label="Fecha"
            required
            dayjs-format-value="YYYY-MM-DD"
            :invalid="!!errors.session_date"
            :message-error="errors.session_date"
          />
          <p
            v-if="isDuplicateDate(fields.session_date.value, existingDates)"
            class="mt-1 text-xs text-amber-deep"
          >
            Este horario ya tiene una clase ese día. Puedes continuar si es
            intencional.
          </p>
        </div>
      </div>

      <!--
        Horas opcionales: si se dejan vacías, la clase hereda el rango del
        horario semanal. El cronograma del aula omite del calendario las clases
        sin hora, así que cargarlas acá es lo que las hace aparecer.
      -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <DatePicketCore
          v-model="fields.start_time.value"
          label="Hora de inicio (hora de Lima)"
          hint-label="Opcional · toma la del horario si se deja vacía."
          time-only
          hour-format="24"
          dayjs-format-input="HH:mm:ss"
          dayjs-format-value="HH:mm:ss"
          :invalid="!!errors.start_time"
          :message-error="errors.start_time"
        />
        <DatePicketCore
          v-model="fields.end_time.value"
          label="Hora de fin (hora de Lima)"
          time-only
          hour-format="24"
          dayjs-format-input="HH:mm:ss"
          dayjs-format-value="HH:mm:ss"
          :invalid="!!errors.end_time"
          :message-error="errors.end_time"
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
