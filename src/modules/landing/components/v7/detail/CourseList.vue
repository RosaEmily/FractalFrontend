<script setup lang="ts">
/** Línea de carrera: un desplegable por curso. */
import { useId } from "vue";
import type { Offer, OfferCourse } from "../../../models/offer.model";
import CourseDates from "./CourseDates.vue";
import DetailMedia from "./DetailMedia.vue";
import ScheduleWeek from "./ScheduleWeek.vue";
import { courseDay, teacherName } from "./detail-format";

defineProps<{ offer: Offer }>();
const emit = defineEmits<{ toggle: [index: number, open: boolean] }>();

const uid = useId();

const summary = (c: OfferCourse) =>
  [teacherName(c), c.start_date && `desde el ${courseDay(c.start_date)}`].filter(Boolean).join(" · ");

/** Abre un curso desde la ruta y lleva allí el foco. */
function show(index: number) {
  const item = document.getElementById(`${uid}-${index}`) as HTMLDetailsElement | null;
  if (!item) return;
  item.open = true;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  item.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  item.querySelector("summary")?.focus({ preventScroll: true });
}
defineExpose({ show });
</script>

<template>
  <div class="dt-mods">
    <details
      v-for="(c, i) in offer.courses" :id="`${uid}-${i}`" :key="i" class="dt-mod" :class="`dt-c${i % 3}`"
      :open="i === 0 || undefined" @toggle="emit('toggle', i, ($event.target as HTMLDetailsElement).open)"
    >
      <summary>
        <span class="dt-num"><small>Curso</small>{{ i + 1 }}</span>
        <span class="dt-mod-t"><b>{{ c.name }}</b><small>{{ summary(c) }}</small></span>
      </summary>
      <div class="dt-mod-body">
        <DetailMedia :src="c.image_url" :alt="c.name" :art="i" data-live />
        <div>
          <p v-if="c.description">{{ c.description }}</p>
          <ul v-if="c.tags?.length" class="dt-tags"><li v-for="t in c.tags" :key="t">{{ t }}</li></ul>
          <ScheduleWeek :schedules="c.schedules" />
          <CourseDates :start="c.start_date" :end="c.end_date" />
        </div>
      </div>
    </details>
  </div>
</template>
