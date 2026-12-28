<script setup lang="ts">
/** Curso suelto: cuándo son las clases. */
import type { Offer } from "../../../models/offer.model";
import CourseDates from "./CourseDates.vue";
import DetailSection from "./DetailSection.vue";
import ScheduleWeek from "./ScheduleWeek.vue";

defineProps<{ offer: Offer }>();
</script>

<template>
  <DetailSection
    title="Cuándo son las clases"
    :sub="offer.courses[0]?.schedules?.length ? 'Clases en vivo con grabación. Las horas se muestran según tu dispositivo.' : undefined"
  >
    <div class="dt-card">
      <ScheduleWeek :schedules="offer.courses[0]?.schedules" />
      <CourseDates :start="offer.courses[0]?.start_date" :end="offer.courses[0]?.end_date" />
    </div>
  </DetailSection>
</template>
