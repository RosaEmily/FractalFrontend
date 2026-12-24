<script setup lang="ts">
import { formatMoment } from "@/shared/utils/viewer-time";
import { computed, ref } from "vue";
import { mdiChevronDown, mdiAccountTieOutline, mdiRoutes } from "@mdi/js";
import { HeroCore } from "@/shared/components";
import { QUOTA_STATE } from "../../services/coordinator.service";
import type { QuotaDTO } from "../../dto/coordinator.dto";
import { AulaCard, AulaPill } from "../ui";
import { formatDate } from "../../utils/format";
import CourseLine from "./course-line.vue";

const props = defineProps<{ quota: QuotaDTO }>();

/** Rojo sobre el cupo, ámbar bajo el mínimo, verde en rango. */
const barClass = computed(() =>
  props.quota.state === "over_max"
    ? "bg-danger-DEFAULT"
    : props.quota.state === "below_min"
      ? "bg-amber-DEFAULT"
      : "bg-success-DEFAULT",
);

/** Línea de carrera: se despliega para ver cada curso con su docente y horario. */
const open = ref(false);
const single = computed(() =>
  props.quota.is_route ? null : props.quota.courses[0],
);
const free = computed(() =>
  Math.max(props.quota.max - props.quota.enrolled, 0),
);
</script>

<template>
  <AulaCard>
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <span
          class="font-mono text-adm-xs text-secondary-400 tracking-[0.06em] uppercase"
        >
          {{ quota.prefix ?? "Cohorte" }}
        </span>
        <p
          class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight mt-1"
        >
          {{ quota.name }}
        </p>
      </div>
      <div class="flex flex-wrap justify-end gap-1.5">
        <AulaPill v-if="quota.is_route" tone="info" size="sm">
          Línea de carrera · {{ quota.courses.length }} cursos
        </AulaPill>
        <AulaPill
          :tone="(QUOTA_STATE[quota.state]?.tone ?? 'neutral') as never"
          size="sm"
        >
          {{ QUOTA_STATE[quota.state]?.label ?? quota.state }}
        </AulaPill>
      </div>
    </div>

    <p class="mt-2 flex items-center gap-1.5 text-adm-sm text-secondary-600">
      <HeroCore
        :path="quota.is_route ? mdiRoutes : mdiAccountTieOutline"
        class="size-4 text-secondary-400"
      />
      <template v-if="quota.teachers.length">
        {{ quota.teachers.length === 1 ? "Dicta" : "Dictan" }}:
        <b class="font-semibold text-secondary-900">{{
          quota.teachers.join(", ")
        }}</b>
      </template>
      <span v-else class="text-warning-DEFAULT">Sin docente asignado</span>
    </p>

    <div class="flex items-end justify-between gap-3 mt-4">
      <div>
        <span class="font-display text-3xl font-extrabold text-secondary-900">{{
          quota.enrolled
        }}</span>
        <span class="text-adm-base text-secondary-500">
          / {{ quota.max }} matriculados</span
        >
      </div>
      <span class="font-mono text-adm-xs text-secondary-400 text-right">
        MÍN {{ quota.min }} · MÁX {{ quota.max }}<br />
        {{ free }} {{ free === 1 ? "cupo libre" : "cupos libres" }}
      </span>
    </div>

    <div
      class="relative h-1.5 rounded-pill bg-control-off overflow-hidden mt-2.5"
    >
      <div
        class="h-full rounded-pill transition-[width] duration-300"
        :class="barClass"
        :style="{ width: `${quota.percent}%` }"
      />
    </div>

    <div v-if="single" class="mt-3 pt-3 border-t border-line-soft">
      <CourseLine
        :course="single.course"
        :schedules="single.schedules"
        :start-date="single.start_date"
        :end-date="single.end_date"
      />
    </div>

    <div
      v-else-if="quota.courses.length"
      class="mt-3 pt-3 border-t border-line-soft"
    >
      <button
        type="button"
        class="flex w-full items-center justify-between text-adm-sm font-semibold text-secondary-700 cursor-pointer"
        :aria-expanded="open"
        @click="open = !open"
      >
        {{
          open
            ? "Ocultar cursos"
            : `Ver los ${quota.courses.length} cursos, docentes y horarios`
        }}
        <HeroCore
          :path="mdiChevronDown"
          class="size-5 text-secondary-400 transition-transform"
          :class="open ? 'rotate-180' : ''"
        />
      </button>
      <div v-if="open" class="mt-3 divide-y divide-line-soft">
        <CourseLine
          v-for="course in quota.courses"
          :key="course.offer_course_id"
          :course="course.course"
          :teacher="course.teacher"
          :schedules="course.schedules"
          :start-date="course.start_date"
          :end-date="course.end_date"
        />
      </div>
    </div>

    <p
      class="font-mono text-adm-xs text-secondary-400 mt-3 pt-3 border-t border-line-soft"
    >
      MATRÍCULA CIERRA EL
      {{
        formatMoment(quota.closes_at_utc, quota.closes_at, (day) =>
          formatDate(day, true),
        ).toUpperCase()
      }}
    </p>
  </AulaCard>
</template>
