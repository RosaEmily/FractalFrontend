<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink } from "vue-router";
import { mdiArrowRight, mdiCertificateOutline } from "@mdi/js";
import { HeroCore } from "@/shared/components";
import type { StudentCourse } from "../models/classroom.model";
import {
  AulaCard,
  AulaEmpty,
  AulaLoadError,
  AulaPill,
  AulaProgress,
  AulaSkeleton,
} from "./ui";
import { formatDate } from "../utils/format";

/**
 * Mis matrículas: agrupadas por matrícula (cómo compró el alumno), cada curso
 * con su portada, estado y avance. Es la pantalla a la que se vuelve para
 * "¿cómo voy?", así que el avance se ve sin entrar al detalle.
 */
const props = defineProps<{
  courses: StudentCourse[] | null;
  failed?: boolean;
}>();

defineEmits<{ retry: [] }>();

const placeholder = new URL("@/assets/course/placeholder.jpg", import.meta.url)
  .href;

type Filter = "all" | "active" | "done";

const filter = ref<Filter>("all");

const isDone = (course: StudentCourse) =>
  !!course.certificate || course.progressStatus === "completed";

const counts = computed(() => {
  const list = props.courses ?? [];
  const done = list.filter(isDone).length;

  return { all: list.length, done, active: list.length - done };
});

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "active", label: "En curso" },
  { key: "done", label: "Terminados" },
];

const groups = computed(() => {
  const visible = (props.courses ?? []).filter((course) =>
    filter.value === "all"
      ? true
      : filter.value === "done"
        ? isDone(course)
        : !isDone(course),
  );

  const map = new Map<
    number,
    {
      id: number;
      offer: string;
      prefix: string | null;
      courses: StudentCourse[];
    }
  >();
  for (const course of visible) {
    const group = map.get(course.enrollmentId) ?? {
      id: course.enrollmentId,
      offer: course.offerName,
      prefix: course.offerPrefix,
      courses: [],
    };
    group.courses.push(course);
    map.set(course.enrollmentId, group);
  }

  return [...map.values()];
});

const certificates = computed(
  () => (props.courses ?? []).filter((course) => course.certificate).length,
);

const period = (course: StudentCourse) =>
  [course.startDate, course.endDate]
    .filter(Boolean)
    .map((date) => formatDate(date as string))
    .join(" – ");
</script>

<template>
  <AulaSkeleton v-if="courses === null" kind="table" :rows="3" />

  <AulaCard v-else-if="failed" pad="lg">
    <AulaLoadError
      title="No pudimos cargar tus matrículas"
      @retry="$emit('retry')"
    />
  </AulaCard>

  <AulaCard v-else-if="!courses.length" pad="lg">
    <AulaEmpty
      title="Aún no tienes matrículas"
      sub="Cuando te matricules en un programa, tus cursos y tu avance aparecerán aquí."
    />
  </AulaCard>

  <div v-else class="flex flex-col gap-5">
    <!-- Resumen + filtro: una sola línea, sin tarjetas que compitan con la lista -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-adm-base text-secondary-500">
        <strong class="font-semibold text-secondary-900">{{
          counts.all
        }}</strong>
        {{ counts.all === 1 ? "curso" : "cursos" }} ·
        <strong class="font-semibold text-secondary-900">{{
          counts.active
        }}</strong>
        en curso ·
        <strong class="font-semibold text-secondary-900">{{
          certificates
        }}</strong>
        {{ certificates === 1 ? "certificado" : "certificados" }}
      </p>

      <div class="flex gap-1.5" role="tablist" aria-label="Filtrar cursos">
        <button
          v-for="item in FILTERS"
          :key="item.key"
          type="button"
          role="tab"
          :aria-selected="filter === item.key"
          class="cursor-pointer rounded-pill border px-3.5 py-1.5 text-adm-sm font-semibold transition-colors"
          :class="
            filter === item.key
              ? 'border-secondary-900 bg-secondary-900 text-white'
              : 'border-line bg-surface-paper text-secondary-500 hover:border-secondary-300'
          "
          @click="filter = item.key"
        >
          {{ item.label }}
          <span class="ml-1 font-mono text-adm-xs opacity-70">
            {{ item.key === "all" ? counts.all : counts[item.key] }}
          </span>
        </button>
      </div>
    </div>

    <AulaCard v-if="!groups.length" pad="lg">
      <AulaEmpty
        title="Nada por aquí"
        sub="Ningún curso coincide con este filtro."
      />
    </AulaCard>

    <AulaCard v-for="group in groups" :key="group.id" pad="none">
      <!-- Cabecera de la matrícula -->
      <div
        class="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-surface-sand/60 px-5 py-3.5"
      >
        <div class="flex min-w-0 items-center gap-2.5">
          <span
            v-if="group.prefix"
            class="rounded-adm-sm bg-surface-paper px-2 py-0.5 font-mono text-adm-xs font-semibold text-secondary-600"
          >
            {{ group.prefix }}
          </span>
          <p
            class="truncate font-display text-adm-md font-bold text-secondary-900"
          >
            {{ group.offer }}
          </p>
          <span class="shrink-0 font-mono text-adm-xs text-secondary-400">
            Matrícula #{{ group.id }}
          </span>
        </div>
        <RouterLink
          :to="{
            name: 'classroom-enrollment',
            params: { enrollmentId: group.id },
          }"
          class="inline-flex items-center gap-1 text-adm-sm font-semibold text-primary-600 hover:underline"
        >
          Ver detalle
          <HeroCore :path="mdiArrowRight" class="size-4" />
        </RouterLink>
      </div>

      <!-- Cursos -->
      <div
        v-for="course in group.courses"
        :key="course.id"
        class="grid grid-cols-[4.5rem_1fr] items-center gap-x-4 gap-y-3 border-b border-line-soft px-5 py-4 last:border-0 sm:grid-cols-[5.5rem_1fr_13rem]"
      >
        <img
          :src="course.courseImage || placeholder"
          alt=""
          class="aspect-video w-full rounded-adm-sm bg-surface-sand object-cover"
          loading="lazy"
          @error="($event.target as HTMLImageElement).src = placeholder"
        />

        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <p class="truncate text-adm-md font-semibold text-secondary-900">
              {{ course.courseName }}
            </p>
            <AulaPill :tone="course.stateTone as never" size="sm">
              {{ course.stateLabel }}
            </AulaPill>
          </div>
          <p class="mt-0.5 truncate text-adm-sm text-secondary-500">
            {{
              course.teacherName
                ? `Docente: ${course.teacherName}`
                : "Docente por asignar"
            }}
            <template v-if="period(course)"> · {{ period(course) }}</template>
          </p>
          <p
            v-if="course.certificate"
            class="mt-1 inline-flex items-center gap-1 text-adm-xs font-semibold text-success-DEFAULT"
          >
            <HeroCore :path="mdiCertificateOutline" class="size-3.5" />
            Certificado disponible
          </p>
        </div>

        <!-- Avance: en móvil ocupa toda la fila -->
        <div class="col-span-2 sm:col-span-1">
          <div
            class="mb-1 flex items-center justify-between text-adm-xs text-secondary-500"
          >
            <span>
              {{
                course.sessionsTotal
                  ? `${course.sessionsDone} de ${course.sessionsTotal} clases`
                  : "Sin clases programadas"
              }}
            </span>
            <span class="font-mono font-semibold text-secondary-900">
              {{ course.sessionsTotal ? `${course.sessionsPercent}%` : "—" }}
            </span>
          </div>
          <AulaProgress
            :value="course.sessionsTotal ? course.sessionsPercent : null"
          />
        </div>
      </div>
    </AulaCard>
  </div>
</template>
