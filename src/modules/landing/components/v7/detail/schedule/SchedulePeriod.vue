<script setup lang="ts">
/** Primera y última clase (o inicio y fin), semanas y total de clases. */
import { computed } from "vue";
import { DAY, WEEK, format, many, weekday, type Classes } from "./horario";

const props = defineProps<{ from: number | null; to: number | null; classes: Classes }>();

const calculated = computed(() => props.classes.first !== null);
const boxes = computed(() => {
  const { from, to, classes } = props;
  const start = calculated.value
    ? { label: "Primera clase", date: classes.first }
    : { label: from === null ? "Inicio" : "Empieza", date: from };
  const end = calculated.value && to !== null && classes.last !== null
    ? { label: "Última clase", date: classes.last }
    : { label: to === null ? "Última clase" : "Termina", date: to };
  return [{ ...start, side: "from" }, { ...end, side: "to" }];
});
const middle = computed(() => {
  const { from, to, classes } = props;
  const weeks = from !== null && to !== null ? Math.ceil(((to - from) / DAY + 1) / 7) : 0;
  return [
    weeks ? many(weeks, "semana", "semanas") : "",
    classes.total ? many(classes.total, "clase prevista", "clases previstas") : "",
  ].filter(Boolean);
});
</script>

<template>
  <div class="hr-span">
    <dl class="hr-period">
      <div v-for="b in boxes" :key="b.side" :class="[b.side, { tbc: b.date === null }]">
        <dt>{{ b.label }}</dt>
        <dd v-if="b.date === null">Por confirmar</dd>
        <dd v-else><small>{{ WEEK[weekday(b.date)] }}</small>{{ format(b.date, { day: "numeric", month: "short", year: "numeric" }) }}</dd>
      </div>
    </dl>
    <p v-if="middle.length" class="hr-mid">
      <template v-for="(m, i) in middle" :key="m"><template v-if="i"> · </template><span>{{ m }}</span></template>
    </p>
    <p v-if="calculated" class="hr-note">Fechas calculadas con los días de clase publicados; no consideran feriados ni reprogramaciones.</p>
  </div>
</template>
