<script setup lang="ts">
/** Forma de la semana, sin texto en los bloques: las horas están en las tarjetas. */
import { computed } from "vue";
import { INITIALS, WEEK, length, minutes, type Schedule } from "./horario";

const props = defineProps<{ list: Schedule[] }>();

/* Lo que pasa de medianoche se dibuja en la columna del día siguiente. */
const parts = computed(() =>
  props.list.filter(length).flatMap((s) => {
    const d = WEEK.indexOf(s.day);
    const from = minutes(s.start_time)!;
    const to = from + length(s);
    return to > 1440 ? [{ d, from, to: 1440 }, { d: (d + 1) % 7, from: 0, to: to - 1440 }] : [{ d, from, to }];
  }).sort((a, b) => a.from - b.from),
);

const scale = computed(() => {
  const first = Math.floor(Math.min(480, ...parts.value.map((p) => p.from)) / 60);
  const last = Math.ceil(Math.max(1140, ...parts.value.map((p) => p.to)) / 60);
  const step = last - first > 16 ? 4 : 2;
  const marks: number[] = [];
  for (let h = Math.ceil(first / step) * step; h < last; h += step) marks.push(h);
  return { first, hours: last - first, marks };
});
const pct = (value: number) => `${((value / (scale.value.hours * 60)) * 100).toFixed(3)}%`;
const top = (hour: number) => ({ top: pct((hour - scale.value.first) * 60) });

/** Las franjas que se pisan comparten la columna, lado a lado. */
const columns = computed(() =>
  WEEK.map((_, i) => {
    const ends: number[] = [];
    const own = parts.value.filter((p) => p.d === i).map((p) => {
      let lane = ends.findIndex((end) => end <= p.from);
      if (lane < 0) lane = ends.length;
      ends[lane] = p.to;
      return { ...p, lane };
    });
    return own.map((p) => ({
      top: pct(p.from - scale.value.first * 60),
      height: pct(p.to - p.from),
      left: `${(p.lane / ends.length) * 100}%`,
      width: `${100 / ends.length}%`,
    }));
  }),
);

const busy = (day: string, i: number) =>
  props.list.some((s) => s.day === day) || parts.value.some((p) => p.d === i);
</script>

<template>
  <div class="hr-grid" role="img" aria-label="Semana: las clases se detallan en la lista de horarios" :style="{ '--hours': scale.hours }">
    <div class="hr-days">
      <span />
      <span v-for="(d, i) in WEEK" :key="d" :class="{ on: busy(d, i) }"><b>{{ d.slice(0, 3) }}</b><i>{{ INITIALS[i] }}</i></span>
    </div>
    <div class="hr-body">
      <div class="hr-axis">
        <span v-for="h in scale.marks" :key="h" :style="top(h)">{{ String(h).padStart(2, "0") }}:00</span>
      </div>
      <div v-for="(blocks, i) in columns" :key="i" class="hr-col">
        <i v-for="(style, n) in blocks" :key="n" :style="style" />
      </div>
      <div class="hr-lines"><u v-for="h in scale.marks" :key="h" :style="top(h)" /></div>
    </div>
  </div>
</template>
