<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useLatestRequest } from "@/shared/composables/useLatestRequest";
import { safeRequest } from "@/shared/utils/request";
import studentService from "../../services/student.service";
import type { CourseStatusFilter } from "../../repositories/student.repository";
import type { StudentCoursesOverview } from "../../models/classroom.model";
import { AulaEmpty, AulaPageHeader, AulaSkeleton } from "../../components/ui";
import CourseCard from "../../components/course-card.vue";

const overview = ref<StudentCoursesOverview | null>(null);
const loading = ref(true);
const loadFailed = ref(false);
const latest = useLatestRequest();
const tab = ref<"active" | "closed" | "all">("active");

/** El conteo en la pestaña evita entrar a una lista vacía para descubrirlo. */
const tabs = computed(() => [
  { key: "active", label: `Activos (${overview.value?.counts.active ?? 0})` },
  { key: "closed", label: `Cerrados (${overview.value?.counts.closed ?? 0})` },
  { key: "all", label: "Todos" },
]);

/**
 * El vacío depende del filtro: "no cerraste ningún curso todavía" dice algo
 * muy distinto de "no tienes cursos", y confundirlos preocupa sin motivo.
 */
const emptyState = computed(() =>
  tab.value === "closed"
    ? {
        title: "Aún no cierras ningún curso",
        sub: "Un curso pasa a cerrado cuando el docente cierra su acta de notas.",
      }
    : {
        title: "Nada por aquí todavía",
        sub: "Cuando se confirme tu matrícula verás tus cursos en esta pantalla.",
      },
);

/** El filtro y el orden (clase más próxima) los resuelve la API. */
const visible = computed(() => overview.value?.items ?? []);

const load = async (status: CourseStatusFilter) => {
  const isCurrent = latest.begin();
  loading.value = true;
  const { data, error } = await safeRequest(() => studentService.overview(status));
  // Una respuesta lenta de otra pestaña no debe pisar la actual.
  if (!isCurrent()) return;
  loadFailed.value = !!error;
  if (!error) overview.value = data;
  loading.value = false;
};

onMounted(() => load(tab.value));
watch(tab, (status) => load(status));
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="MIS CURSOS"
      title="Cursos"
      sub="Todos los cursos a los que tienes acceso, de líneas de carrera y de cursos sueltos, ordenados por la clase más próxima."
    />

    <div class="flex gap-1 mb-5 border-b border-line">
      <button
        v-for="item in tabs"
        :key="item.key"
        type="button"
        class="px-3.5 py-2 text-adm-base border-b-2 -mb-px transition-colors cursor-pointer"
        :class="
          tab === item.key
            ? 'border-primary-500 text-primary-500 font-semibold'
            : 'border-transparent text-secondary-500'
        "
        @click="tab = item.key as never"
      >
        {{ item.label }}
      </button>
    </div>

    <AulaSkeleton v-if="loading" kind="table" :rows="4" />

    <div v-else-if="visible.length" class="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
      <CourseCard
        v-for="course in visible"
        :key="course.id"
        :course="course"
        from="classroom.courses"
      />
    </div>

    <AulaEmpty
      v-else-if="loadFailed"
      title="No pudimos cargar tus cursos"
      sub="Revisa tu conexión e inténtalo de nuevo."
    >
      <button type="button" class="text-adm-base font-semibold text-primary-500 underline cursor-pointer" @click="load(tab as never)">
        Reintentar
      </button>
    </AulaEmpty>

    <AulaEmpty v-else :title="emptyState.title" :sub="emptyState.sub" />
  </div>
</template>
