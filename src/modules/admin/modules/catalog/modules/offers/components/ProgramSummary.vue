<script setup lang="ts">
/**
 * Resumen del alta de programa (columna oscura del diseño): lo que se va a
 * crear, antes de guardar. El mini calendario ubica cada curso en el tiempo
 * y lo tiñe de ámbar si su tarjeta tiene avisos.
 */
import { computed } from "vue";
import { ButtonCore, HeroCore } from "@/shared/components";
import { mdiAlertOutline, mdiCheckCircle, mdiCircleOutline } from "@mdi/js";
import type { OfferCourseItem } from "../models/offer.model";
import type { OfferPlan } from "../models/offer-plan.model";
import { dayLabel } from "../utils/offer-form";
import { formatMoney } from "@/shared/utils/format";
import { viewerSchedule } from "@/shared/utils/viewer-time";

const props = defineProps<{
  name: string;
  items: OfferCourseItem[];
  /** Calendario calculado por la API; null mientras no hay cursos con fechas. */
  plan: OfferPlan | null;
  minStudents: number | null;
  maxStudents: number | null;
  price: number | null;
  /** Símbolo de la moneda (S/, $); el código ISO solo si no tiene símbolo. */
  currencySymbol: string;
  enrollmentStart: string | null;
  enrollmentEnd: string | null;
  loading: boolean;
  /** Problemas que impiden guardar (tras intentar crear). */
  problems: string[];
  /** Inicio de clases; solo el alta lo manda (undefined = no se evalúa). */
  classStart?: string | null;
  /** Texto del botón: el alta y la edición comparten el resumen. */
  submitLabel?: string;
}>();

defineEmits<{ submit: [] }>();

const DAY_SHORT: Record<string, string> = {
  monday: "Lun",
  tuesday: "Mar",
  wednesday: "Mié",
  thursday: "Jue",
  friday: "Vie",
  saturday: "Sáb",
  sunday: "Dom",
};

const rows = computed(() =>
  props.items.map((item, index) => {
    const course = props.plan?.courses[index];
    return {
      name: item.name,
      weeks: course?.weeks ?? null,
      left: course?.leftPct ?? 0,
      width: course?.widthPct ?? 0,
      start: dayLabel(item.startDate),
      schedule: item.schedules.length
        ? item.schedules
            .map((sch) => {
              const view = viewerSchedule(sch);
              return `${DAY_SHORT[view.day] ?? "—"} ${view.startTime}–${view.endTime}`;
            })
            .join(" · ")
        : "sin horario",
      conflict: course?.conflict ?? false,
    };
  }),
);

/*
 * Lista viva de lo que falta: el aviso de error solo aparecía tras intentar
 * guardar y el coordinador no sabía qué le faltaba.
 */
const checklist = computed(() => {
  const list: { label: string; done: boolean }[] = [];
  if (props.classStart !== undefined) {
    list.push({ label: "Fecha de inicio de clases", done: !!props.classStart });
  }
  const { minStudents: min, maxStudents: max } = props;
  list.push({
    label: "Cupo mínimo y máximo coherentes",
    done: min != null && max != null && min >= 1 && min <= max,
  });
  list.push({ label: "Precio del programa", done: props.price != null });
  const noTeacher = props.items.filter((i) => !i.teacherId).length;
  const noSchedule = props.items.filter((i) => !i.schedules.length).length;
  list.push({
    label: noTeacher
      ? `Docente en ${noTeacher} curso${noTeacher > 1 ? "s" : ""}`
      : "Docente en cada curso",
    done: noTeacher === 0,
  });
  list.push({
    label: noSchedule
      ? `Horario en ${noSchedule} curso${noSchedule > 1 ? "s" : ""}`
      : "Horario en cada curso",
    done: noSchedule === 0,
  });
  return list;
});
const pendingCount = computed(
  () => checklist.value.filter((c) => !c.done).length,
);

const hasSpan = computed(
  () => !!props.plan?.firstClass && !!props.plan.lastClass,
);

const weeklyHours = computed(() =>
  props.plan?.weeklyHours ? `${props.plan.weeklyHours} h` : null,
);

const priceLabel = computed(() =>
  formatMoney(props.price, { symbol: props.currencySymbol, empty: "—" }),
);

const classesRange = computed(() =>
  hasSpan.value
    ? `${dayLabel(props.plan?.firstClass)} – ${dayLabel(props.plan?.lastClass)}`
    : "—",
);
</script>

<template>
  <aside
    class="flex flex-col gap-4 rounded-adm-lg bg-secondary-900 p-5.5 text-white"
  >
    <p
      class="font-mono text-[0.656rem] uppercase tracking-[0.08em] text-white/55"
    >
      Resumen
    </p>
    <p class="text-[0.938rem] font-bold">{{ name || "—" }}</p>

    <!-- Mini calendario: un carril por curso. -->
    <div v-if="hasSpan" class="flex flex-col gap-3">
      <div v-for="(row, index) in rows" :key="index">
        <div class="mb-1 flex items-baseline justify-between gap-2">
          <span class="truncate text-xs font-bold" v-tooltip.top="row.name">{{
            row.name
          }}</span>
          <span
            v-if="row.weeks"
            class="shrink-0 font-mono text-[0.594rem] text-white/55"
            >{{ row.weeks }} sem.</span
          >
        </div>
        <div class="relative h-2 rounded-full bg-white/10">
          <div
            class="absolute h-full rounded-full"
            :class="row.conflict ? 'bg-amber-DEFAULT' : 'bg-primary-500'"
            :style="{ left: `${row.left}%`, width: `${row.width}%` }"
          />
        </div>
        <div
          class="mt-1 flex flex-col gap-px font-mono text-[0.563rem] text-white/50"
        >
          <span>Inicia {{ row.start }}</span>
          <span class="break-words">{{ row.schedule }}</span>
          <span
            v-if="row.conflict"
            class="mt-0.5 flex items-center gap-1 font-body text-[0.656rem] font-semibold text-amber-DEFAULT"
          >
            <HeroCore :path="mdiAlertOutline" class="size-3" />
            Horario con conflicto
          </span>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      <div class="summary-stat">
        <p class="summary-stat__label">Clases estimadas</p>
        <p class="summary-stat__value">{{ plan?.totalClasses || "—" }}</p>
      </div>
      <div class="summary-stat">
        <p class="summary-stat__label">Duración total</p>
        <p class="summary-stat__value">
          {{ plan?.weeks ? `${plan.weeks} sem.` : "—" }}
        </p>
      </div>
      <div class="summary-stat">
        <p class="summary-stat__label">Horas / semana</p>
        <p class="summary-stat__value">{{ weeklyHours ?? "—" }}</p>
      </div>
      <div class="summary-stat">
        <p class="summary-stat__label">Cupo</p>
        <p class="summary-stat__value">
          {{ minStudents ?? "—" }}–{{ maxStudents ?? "—" }}
        </p>
      </div>
    </div>

    <div class="h-px bg-white/15" />

    <dl class="flex flex-col gap-1.5 text-[0.781rem]">
      <div class="flex justify-between gap-2.5">
        <dt class="text-white/60">Matrícula</dt>
        <dd class="text-right font-semibold">
          {{
            enrollmentStart
              ? `${dayLabel(enrollmentStart)} – ${dayLabel(enrollmentEnd)}`
              : "—"
          }}
        </dd>
      </div>
      <div class="flex justify-between gap-2.5">
        <dt class="text-white/60">Clases</dt>
        <dd class="text-right font-semibold">{{ classesRange }}</dd>
      </div>
      <div class="flex justify-between gap-2.5">
        <dt class="text-white/60">Precio</dt>
        <dd class="text-right font-semibold">{{ priceLabel }}</dd>
      </div>
    </dl>

    <p
      class="font-mono text-[0.656rem] uppercase tracking-[0.08em] text-white/55"
    >
      {{
        pendingCount
          ? `Falta${pendingCount > 1 ? "n" : ""} ${pendingCount}`
          : "Todo listo para crear"
      }}
    </p>
    <ul
      class="-mt-2 flex flex-col gap-1.5 text-[0.781rem]"
      aria-label="Lo que falta para crear"
    >
      <li
        v-for="item in checklist"
        :key="item.label"
        class="flex items-center gap-2"
        :class="item.done ? 'text-white/60' : 'font-semibold text-white'"
      >
        <HeroCore
          :path="item.done ? mdiCheckCircle : mdiCircleOutline"
          class="size-4 shrink-0"
          :class="item.done ? 'text-success-DEFAULT' : 'text-amber-DEFAULT'"
        />
        {{ item.label }}
      </li>
    </ul>

    <ul
      v-if="problems.length"
      class="flex flex-col gap-1 rounded-adm-sm bg-white/10 px-3 py-2.5 text-[0.719rem] text-amber-DEFAULT"
    >
      <li v-for="problem in problems" :key="problem">{{ problem }}</li>
    </ul>

    <ButtonCore
      class="mt-1"
      rounded
      :label="submitLabel ?? 'Crear programa'"
      :loading="loading"
      @click="$emit('submit')"
    />
  </aside>
</template>

<style scoped src="./ProgramSummary.css"></style>
