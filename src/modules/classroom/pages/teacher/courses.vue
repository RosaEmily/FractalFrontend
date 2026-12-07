<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { safeRequest } from "@/shared/utils/request";
import teacherService from "../../services/teacher.service";
import type {
  TeacherCourseDTO,
  TeacherCourseGroupDTO,
} from "../../dto/teacher.dto";
import {
  AulaEmpty,
  AulaNotice,
  AulaPageHeader,
  AulaSkeleton,
} from "../../components/ui";
import { formatDate } from "../../utils/format";

const router = useRouter();

const courses = ref<TeacherCourseDTO[]>([]);
const groups = ref<TeacherCourseGroupDTO[]>([]);
const loading = ref(true);

/**
 * Orden por urgencia y agrupación por cohorte las resuelve la API
 * (`?group=offer`): primero lo que está en curso, luego lo próximo a iniciar,
 * al final lo cerrado; el curso destacado de cada grupo viene en `is_featured`.
 */

/**
 * La línea de estado del curso: la API decide cuál aplica (`meta_kind`), en el
 * orden de prioridad del diseño; acá solo se redacta.
 */
const metaChip = (course: TeacherCourseDTO): string => {
  switch (course.meta_kind) {
    case "no_sessions":
      return "Sin clases generadas";
    case "not_started":
      return `Inicia ${formatDate(course.start_date)}`;
    case "completed":
      return "Cerrado";
    default:
      return `${course.students_count} ${course.students_count === 1 ? "alumno" : "alumnos"}`;
  }
};

/**
 * Un curso en marcha lleva a sus clases; uno cerrado, a su acta. Es lo que el
 * docente quiere hacer en cada caso.
 */
const open = (course: TeacherCourseDTO) => {
  // El chip atenuado no navega: sin sesiones no hay pantalla que abrir.
  if (!course.has_sessions) return;

  router.push({
    name:
      course.state === "completed"
        ? "classroom-teacher-finals"
        : "classroom-teacher-sessions",
    query: { course: course.id },
  });
};

/** Cursos sin clases generadas: los nombra el aviso del pie. */
const withoutSessions = computed(() =>
  courses.value.filter((c) => !c.has_sessions),
);

onMounted(async () => {
  const { data } = await safeRequest(() => teacherService.coursesOverview("offer"));
  courses.value = data?.items ?? [];
  groups.value = data?.groups ?? [];
  loading.value = false;
});
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="ASIGNACIÓN DOCENTE"
      title="Mis cursos"
      sub="Cada curso que dictas es un curso dentro de un grupo, con su propio horario, sus clases y su cuadro de evaluación. Primero lo que está en curso, luego lo próximo a iniciar, al final lo cerrado."
    />

    <AulaSkeleton v-if="loading" kind="table" :rows="4" />

    <div v-else-if="courses.length" class="flex flex-col gap-4">
      <!-- Una caja por GRUPO; sus cursos van dentro. -->
      <div
        v-for="group in groups"
        :key="group.offer_id"
        class="rounded-adm-lg border-[1.5px] border-line bg-surface-paper p-4"
      >
        <div class="flex items-baseline gap-2.5 flex-wrap mb-3 px-0.5">
          <span class="font-display text-adm-base font-bold text-secondary-900">
            {{ group.name }}
          </span>
          <span
            class="font-mono text-adm-xs uppercase tracking-[0.04em] text-secondary-400"
          >
            Grupo {{ group.prefix }} ·
            {{
              group.courses.length === 1
                ? "curso suelto"
                : `${group.courses.length} cursos a tu cargo`
            }}
          </span>
        </div>

        <!--
          CHIPS, no tarjetas: el diseño (`teacher.jsx:140`) pinta un botón
          compacto por curso con el nombre y UNA línea de meta.

          ⚠️ Las tarjetas con Alumnos/Clases/Pesos y barra de avance eran
          invención mía: llenaban la pantalla de números que el docente no
          necesita para ELEGIR un curso, y con 4 grupos había que hacer scroll
          para ver qué dicta.
        -->
        <div class="flex flex-wrap gap-2.5">
          <button
            v-for="course in group.courses"
            :key="course.id"
            type="button"
            class="box-border min-w-[10.5rem] rounded-adm-md border-[1.5px] px-3.5 py-2.5 text-left transition-colors"
            :class="[
              course.is_featured
                ? 'border-primary-500 bg-accent-soft'
                : 'border-line bg-surface-page',
              course.has_sessions
                ? 'cursor-pointer'
                : 'cursor-default opacity-50',
            ]"
            :title="
              course.has_sessions
                ? undefined
                : 'Todavía sin ficha completa (sesiones/notas) cargada'
            "
            @click="open(course)"
          >
            <span
              class="block text-adm-base font-bold"
              :class="
                course.is_featured ? 'text-primary-600' : 'text-secondary-900'
              "
            >
              {{ course.course_name }}
            </span>
            <span
              class="mt-[0.1875rem] block font-mono text-adm-xs uppercase tracking-[0.03em]"
              :class="
                course.is_featured ? 'text-primary-600' : 'text-secondary-400'
              "
            >
              {{ metaChip(course) }}
            </span>
          </button>
        </div>
      </div>
    </div>

    <AulaEmpty
      v-else
      title="Aún no tienes cursos asignados"
      sub="Coordinación académica te asigna los cursos de cada grupo antes de que empiecen."
    />

    <!--
      El aviso NOMBRA el curso: "hay cursos sin clases" obliga a revisarlos uno
      por uno para encontrar cuál.
    -->
    <AulaNotice
      v-if="withoutSessions.length"
      tone="warning"
      class="mt-5"
      :title="`${withoutSessions[0]?.course_name} · ${withoutSessions[0]?.offer_prefix ?? withoutSessions[0]?.offer_name} inicia el ${formatDate(withoutSessions[0]?.start_date ?? null, true)} sin clases generadas`"
    >
      El horario ya existe pero no hay clases creadas, así que los alumnos no
      ven fechas ni enlaces. Las genera coordinación académica desde el horario.
    </AulaNotice>
  </div>
</template>
