<script setup lang="ts">
/** Semana con los días de clase y el detalle de horas, ya en la zona del navegador. */
import { computed, ref } from "vue";
import type { OfferCourse } from "../../../models/offer.model";
import { clockTime } from "./detail-format";

const props = defineProps<{ schedules?: OfferCourse["schedules"] }>();

const WEEK = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const key = (day: string) => day.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const active = ref<string | null>(null);
const on = computed(() => new Set((props.schedules ?? []).map((s) => key(s.day))));

const minutes = (time: string) => {
  const [h, m] = String(time).split(":");
  return Number(h) * 60 + Number(m);
};

const rows = computed(() =>
  (props.schedules ?? []).map((s) => {
    const length = (minutes(s.end_time) - minutes(s.start_time) + 1440) % 1440;
    const hours = length / 60;
    /* Franja del día (7:00 a 23:00) que ocupa la clase. */
    const at = (value: number) => Math.min(1, Math.max(0, (value / 60 - 7) / 16));
    const a = at(minutes(s.start_time));
    const w = at(minutes(s.start_time) + length) - a;
    return {
      day: s.day,
      id: key(s.day),
      range: `${clockTime(s.start_time)} – ${clockTime(s.end_time)}`,
      hours: hours > 0 ? `${hours.toLocaleString("es-PE", { maximumFractionDigits: 1 })} ${hours === 1 ? "hora" : "horas"}` : "",
      span: w > 0 ? { "--a": a, "--w": w } : null,
    };
  }),
);
</script>

<template>
  <p v-if="!rows.length" class="dt-note">Todavía no se publica el horario. Un asesor puede confirmártelo por WhatsApp.</p>
  <div v-else class="dt-sched">
    <div class="dt-week">
      <template v-for="(d, i) in WEEK" :key="d">
        <button
          v-if="on.has(key(d))" type="button" class="on" :class="{ hl: active === key(d) }" :style="{ '--i': i }"
          :aria-label="`Resaltar el horario del ${d.toLowerCase()}`"
          @pointerover="active = key(d)" @focus="active = key(d)" @click="active = key(d)"
        >{{ d.slice(0, 3) }}</button>
        <span v-else aria-hidden="true">{{ d.slice(0, 3) }}</span>
      </template>
    </div>
    <ul class="dt-times">
      <li v-for="(r, i) in rows" :key="i" :class="{ hl: active === r.id }" @pointerover="active = r.id" @click="active = r.id">
        <b>{{ r.day }}</b><span>{{ r.range }}</span><small>{{ r.hours }}</small>
        <i v-if="r.span" class="dt-span" aria-hidden="true"><i :style="r.span" /></i>
      </li>
    </ul>
  </div>
</template>
