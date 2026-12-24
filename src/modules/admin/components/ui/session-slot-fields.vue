<script setup lang="ts">
/**
 * Fecha y horas de una clase en la zona del navegador. Los modelos siguen en
 * hora de Lima, que es lo que valida y guarda la API.
 */
import { computed } from "vue";
import dayjs from "dayjs";
import { DatePicketCore } from "@/shared/components";
import { limaToViewer, viewerToLima } from "@/shared/utils/viewer-time";

const date = defineModel<string | null>("date", { required: true });
const start = defineModel<string | null>("start", { required: true });
const end = defineModel<string | null>("end", { required: true });

const props = defineProps<{
  /** Inicio del horario: ubica el día cuando la clase no tiene hora propia. */
  fallbackStart?: string | null;
  errors: {
    session_date?: string;
    start_time?: string;
    end_time?: string;
  };
}>();

/** Fecha de Lima de referencia para convertir las horas. */
const limaDate = () => date.value ?? dayjs().format("YYYY-MM-DD");

const viewStart = computed(() =>
  start.value ? limaToViewer(limaDate(), start.value).time : null,
);
const viewEnd = computed(() =>
  end.value ? limaToViewer(limaDate(), end.value).time : null,
);
const viewDate = computed(() => {
  const time = start.value ?? props.fallbackStart;
  return date.value && time ? limaToViewer(date.value, time).date : date.value;
});

const viewerRef = () => viewDate.value ?? dayjs().format("YYYY-MM-DD");

const setDate = (value: unknown) => {
  const day = (value as string | null) || null;
  const time = start.value ?? props.fallbackStart;
  date.value =
    day && time
      ? viewerToLima(day, limaToViewer(limaDate(), time).time).date
      : day;
};

const setStart = (value: unknown) => {
  const time = (value as string | null) || null;
  if (!time) {
    start.value = null;
    return;
  }
  const day = viewerRef();
  const until = viewEnd.value;
  const lima = viewerToLima(day, time);
  if (date.value) date.value = lima.date;
  start.value = lima.time;
  if (until) end.value = viewerToLima(day, until).time;
};

const setEnd = (value: unknown) => {
  const time = (value as string | null) || null;
  end.value = time ? viewerToLima(viewerRef(), time).time : null;
};
</script>

<template>
  <DatePicketCore
    :model-value="viewDate"
    label="Fecha"
    required
    dayjs-format-value="YYYY-MM-DD"
    :invalid="!!errors.session_date"
    :message-error="errors.session_date"
    @update:model-value="setDate"
  />
  <!--
    Horas opcionales: si se dejan vacías, la clase hereda el rango del horario
    semanal. El cronograma del aula omite las clases sin hora.
  -->
  <DatePicketCore
    :model-value="viewStart"
    label="Hora de inicio"
    hint-label="Opcional · toma la del horario si se deja vacía."
    time-only
    hour-format="24"
    dayjs-format-input="HH:mm:ss"
    dayjs-format-value="HH:mm:ss"
    :invalid="!!errors.start_time"
    :message-error="errors.start_time"
    @update:model-value="setStart"
  />
  <DatePicketCore
    :model-value="viewEnd"
    label="Hora de fin"
    time-only
    hour-format="24"
    dayjs-format-input="HH:mm:ss"
    dayjs-format-value="HH:mm:ss"
    :invalid="!!errors.end_time"
    :message-error="errors.end_time"
    @update:model-value="setEnd"
  />
</template>
