<script setup lang="ts">
import { courseDay } from "./detail-format";

defineProps<{ start?: string; end?: string }>();
</script>

<template>
  <dl v-if="start || end" class="dt-dates">
    <div v-if="start"><dt>Empieza</dt><dd>{{ courseDay(start) }}</dd></div>
    <div v-if="end"><dt>Termina</dt><dd>{{ courseDay(end) }}</dd></div>
  </dl>
</template>
