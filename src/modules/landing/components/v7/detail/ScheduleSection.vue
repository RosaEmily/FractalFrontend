<script setup lang="ts">
/** Curso suelto: cuándo son las clases. */
import type { Offer } from "../../../models/offer.model";
import DetailSection from "./DetailSection.vue";
import ClassSchedule from "./schedule/ClassSchedule.vue";

defineProps<{ offer: Offer }>();
</script>

<template>
  <DetailSection
    title="Cuándo son las clases"
    :sub="offer.courses[0]?.schedules?.length ? 'Clases en vivo.' : undefined"
  >
    <div class="dt-card">
      <ClassSchedule :course="offer.courses[0]" />
    </div>
  </DetailSection>
</template>
