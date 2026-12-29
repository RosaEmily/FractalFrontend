<script setup lang="ts">
/** Una tarjeta por día, con sus horas. */
import { computed } from "vue";
import { WEEK, duration, length, minutes, timeLabel, type Schedule } from "./horario";

const props = defineProps<{ list: Schedule[] }>();

const ICONS = {
  sun: "M12 8a4 4 0 1 0 .01 0zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5",
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z",
  clock: "M12 2a10 10 0 1 0 .01 0zM12 7v5l3 2",
};

const icon = (own: Schedule[]) => {
  const kinds = new Set(own.map((s) => {
    const from = minutes(s.start_time);
    return from === null ? "clock" : from < 1080 ? "sun" : "moon";
  }));
  return ICONS[kinds.size === 1 ? [...kinds][0]! : "clock"];
};

const detail = (s: Schedule) => {
  const long = length(s);
  if (!long) return "";
  return minutes(s.start_time)! + long > 1440 ? `${duration(long)} · termina al día siguiente` : duration(long);
};

const days = computed(() =>
  WEEK.map((day) => ({ day, own: props.list.filter((s) => s.day === day) })).filter((d) => d.own.length),
);
</script>

<template>
  <ul class="hr-cards">
    <li v-for="d in days" :key="d.day">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="icon(d.own)" /></svg>
      <b>{{ d.day }}</b>
      <ul>
        <li v-for="(s, i) in d.own" :key="i">
          <span :class="{ tbc: minutes(s.start_time) === null }">{{ timeLabel(s) }}</span>
          <small v-if="detail(s)">{{ detail(s) }}</small>
        </li>
      </ul>
    </li>
  </ul>
</template>
