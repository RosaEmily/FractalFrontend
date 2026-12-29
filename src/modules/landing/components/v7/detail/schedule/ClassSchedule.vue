<script setup lang="ts">
/** Cuándo son las clases de un curso: frase, periodo, tarjetas y, a elección, semana o calendario. */
import { computed, ref } from "vue";
import type { OfferCourse } from "../../../../models/offer.model";
import ScheduleCalendar from "./ScheduleCalendar.vue";
import ScheduleCards from "./ScheduleCards.vue";
import ScheduleGrid from "./ScheduleGrid.vue";
import SchedulePeriod from "./SchedulePeriod.vue";
import { classDates, duration, length, many, parseDate, phrase, sortSchedules } from "./horario";
import "./horario.css";

const props = defineProps<{ course?: OfferCourse }>();

const list = computed(() => sortSchedules(props.course?.schedules));
const range = computed(() => {
  const from = parseDate(props.course?.start_date);
  const to = parseDate(props.course?.end_date);
  return from !== null && to !== null && to < from ? { from: null, to: null } : { from, to };
});
const classes = computed(() => classDates(list.value, range.value.from, range.value.to));
const dated = computed(() => range.value.from !== null || range.value.to !== null);
/* Sin la duración de todas las clases, el total de horas saldría incompleto. */
const total = computed(() =>
  list.value.every(length) ? list.value.reduce((sum, s) => sum + length(s), 0) : 0,
);

const views = computed(() => [
  ...(list.value.some(length) ? [{ key: "week", name: "Semana" }] : []),
  ...(classes.value.first !== null ? [{ key: "cal", name: "Calendario" }] : []),
]);
const picked = ref("week");
const view = computed(() => (views.value.some((v) => v.key === picked.value) ? picked.value : views.value[0]?.key));
</script>

<template>
  <div class="hr">
    <div v-if="!list.length" class="hr-in">
      <div class="hr-say">
        <h3>{{ dated ? "Horario" : "Fechas y horario" }} por confirmar</h3>
        <p>Un asesor puede confirmártelo{{ dated ? "" : "s" }} por WhatsApp.</p>
      </div>
      <SchedulePeriod v-if="dated" :from="range.from" :to="range.to" :classes="classes" />
    </div>
    <div v-else class="hr-in">
      <div class="hr-say">
        <h3>{{ phrase(list) }}</h3>
        <p>{{ many(list.length, "clase", "clases") }} por semana<template v-if="total"> · {{ duration(total) }} por semana</template></p>
      </div>
      <SchedulePeriod v-if="dated" :from="range.from" :to="range.to" :classes="classes" />
      <p v-else class="hr-span hr-note">Fechas de inicio y fin por confirmar.</p>
      <ScheduleCards :list="list" />
      <div v-if="views.length" class="hr-views">
        <div v-if="views.length > 1" class="hr-tabs" role="group" aria-label="Cómo ver las clases">
          <button v-for="v in views" :key="v.key" type="button" :aria-pressed="view === v.key" @click="picked = v.key">
            {{ v.name }}
          </button>
        </div>
        <div v-if="views.some((v) => v.key === 'week')" v-show="view === 'week'" class="hr-view week">
          <ScheduleGrid :list="list" />
        </div>
        <div v-if="views.some((v) => v.key === 'cal')" v-show="view === 'cal'" class="hr-view cal">
          <ScheduleCalendar :classes="classes" />
        </div>
      </div>
    </div>
  </div>
</template>
