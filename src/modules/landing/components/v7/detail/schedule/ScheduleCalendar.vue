<script setup lang="ts">
/** Meses con las fechas de clase marcadas. */
import { computed, ref } from "vue";
import { INITIALS, WEEK, format, weekday, type Classes } from "./horario";

const MONTHS = 24;

const props = defineProps<{ classes: Classes }>();

const open = ref(false);

const calendar = computed(() => {
  const { days, first, last } = props.classes;
  if (first === null) return { months: [], all: 0 };
  const a = new Date(first);
  const b = new Date(last ?? first);
  const all = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth() + 1;
  /* Sin fecha de fin solo se muestra el primer mes. */
  const end = last ?? Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 0);

  const cell = (date: number, day: number) => {
    const count = date >= first && date <= end ? (days.get(date) ?? 0) : 0;
    const edge = !count ? "" : date === first ? "first" : date === last ? "last" : "";
    const say = edge === "first" ? "Primera clase" : edge === "last" ? "Última clase" : count ? "Clase" : "";
    const tone = count ? ["on", edge] : date < first || date > end ? ["out"] : [];
    return { day, count, say, tone };
  };

  const months = Array.from({ length: Math.min(MONTHS, all) }, (_, i) => {
    const start = Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + i, 1);
    const d = new Date(start);
    const size = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    const cells: (ReturnType<typeof cell> | null)[] = Array(weekday(start)).fill(null);
    for (let n = 1; n <= size; n++) cells.push(cell(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), n), n));
    while (cells.length % 7) cells.push(null);
    const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
    return { key: start, title: `${format(start, { month: "long" })} ${d.getUTCFullYear()}`, weeks };
  });
  return { months, all };
});

const more = (n: number) => (n === 1 ? "Ver el último mes" : `Ver los otros ${n} meses`);
const note = computed(() => {
  if (props.classes.last === null) return "Se muestra solo el primer mes.";
  const { months, all } = calendar.value;
  return all > months.length ? `Se muestran los primeros ${months.length} meses.` : "";
});
</script>

<template>
  <p class="hr-key">
    <span class="first">Primera clase</span><span>Clase</span><span v-if="classes.last !== null" class="last">Última clase</span>
  </p>
  <div class="hr-months" :class="{ all: open }">
    <table v-for="m in calendar.months" :key="m.key" class="hr-month">
      <caption>{{ m.title }}</caption>
      <thead>
        <tr><th v-for="(w, i) in WEEK" :key="w" scope="col" :abbr="w">{{ INITIALS[i] }}</th></tr>
      </thead>
      <tbody>
        <tr v-for="(week, w) in m.weeks" :key="w">
          <td v-for="(c, i) in week" :key="i" :class="c?.tone">
            <span v-if="c">{{ c.day }}<em v-if="c.say" class="hr-sr">, {{ c.say }}</em><sup v-if="c.count > 1" aria-hidden="true">{{ c.count }}</sup></span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <button
    v-if="calendar.months.length > 1" type="button" class="hr-more"
    :class="{ big: calendar.months.length > 4, open }" :aria-expanded="open" @click="open = !open"
  >
    <span class="narrow">{{ more(calendar.months.length - 1) }}</span>
    <span v-if="calendar.months.length > 4" class="wide">{{ more(calendar.months.length - 4) }}</span>
    <span class="less">Ver menos</span>
  </button>
  <p v-if="note" class="hr-note">{{ note }}</p>
</template>
