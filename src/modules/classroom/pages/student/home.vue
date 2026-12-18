<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { HeroCore } from "@/shared/components";
import { safeRequest } from "@/shared/utils/request";
import {
  mdiBookOpenPageVariantOutline,
  mdiCalendarCheckOutline,
  mdiCertificateOutline,
  mdiVideoOutline,
  mdiArrowRight,
} from "@mdi/js";
import studentService from "../../services/student.service";
import type { StudentCoursesOverview } from "../../models/classroom.model";
import { useClassroomRole } from "../../composables/useClassroomRole";
import {
  AulaCard,
  AulaEmpty,
  AulaPageHeader,
  AulaSkeleton,
  AulaStat,
} from "../../components/ui";
import CourseCard from "../../components/course-card.vue";
import {
  formatDate,
  formatPercent,
  formatScore,
  formatTimeRange,
  weekdayLabel,
} from "../../utils/format";
import { todayLima } from "@/shared/utils/lima-date";

const router = useRouter();
const { user } = useClassroomRole();

/** Cursos en marcha y el resumen global: todo lo calcula la API. */
const overview = ref<StudentCoursesOverview | null>(null);
const loading = ref(true);
const loadFailed = ref(false);

const summary = computed(() => overview.value?.summary ?? null);
const nextSession = computed(() => summary.value?.nextSession ?? null);

const goToNextSession = () => {
  if (!nextSession.value) return;
  router.push({
    name: "classroom-session",
    params: { sessionId: nextSession.value.id },
    query: { from: "classroom.home" },
  });
};

const load = async () => {
  loading.value = true;
  const { data, error } = await safeRequest(() => studentService.overview("in_progress"));
  loadFailed.value = !!error;
  if (!error) overview.value = data;
  loading.value = false;
};

onMounted(load);
</script>

<template>
  <div>
    <AulaPageHeader
      :eyebrow="`${weekdayLabel(todayLima())} · Lima`"
      :title="`Hola, ${user?.first_name ?? ''}`"
      :sub="
        summary?.inProgress
          ? `Tienes ${summary.inProgress} curso${summary.inProgress === 1 ? '' : 's'} en marcha.`
          : 'Acá verás tus clases, notas y certificados.'
      "
    />

    <AulaSkeleton v-if="loading" kind="page" :rows="4" />

    <AulaEmpty
      v-else-if="loadFailed"
      title="No pudimos cargar tu aula"
      sub="Revisa tu conexión e inténtalo de nuevo."
    >
      <button type="button" class="text-adm-base font-semibold text-primary-500 underline cursor-pointer" @click="load">
        Reintentar
      </button>
    </AulaEmpty>

    <template v-else>
      <!-- Próxima clase: lo primero que el alumno viene a mirar -->
      <AulaCard
        v-if="nextSession"
        tone="ink"
        class="mb-5"
      >
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="min-w-0">
            <span
              class="font-mono text-adm-xs text-white/60 tracking-[0.08em] uppercase"
            >
              Próxima clase en vivo
            </span>
            <p
              class="font-display text-2xl font-bold text-white tracking-tight mt-2"
            >
              {{ nextSession.topic ?? nextSession.courseName }}
            </p>
            <p class="text-adm-base text-white/70 mt-1.5">
              {{ nextSession.courseName }} ·
              {{ formatDate(nextSession.date, true) }} ·
              {{ formatTimeRange(nextSession.startTime, nextSession.endTime) }}
            </p>
          </div>
          <button
            type="button"
            class="v3-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-pill bg-primary-500 text-white text-adm-base font-semibold cursor-pointer"
            @click="goToNextSession"
          >
            <HeroCore :path="mdiVideoOutline" class="size-4" />
            Ir a la clase
          </button>
        </div>
      </AulaCard>

      <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4 mb-6">
        <AulaStat
          label="Cursos en marcha"
          :value="summary?.inProgress || '—'"
          :icon="mdiBookOpenPageVariantOutline"
        />
        <AulaStat
          label="Mi asistencia"
          :value="formatPercent(summary?.attendance.percent)"
          :delta="
            summary?.attendance.percent == null
              ? 'Sin clases marcadas todavía'
              : `${summary.attendance.late} tardanzas · ${summary.attendance.absent} faltas`
          "
          :icon="mdiCalendarCheckOutline"
          tone="success"
        />
        <AulaStat
          label="Certificados"
          :value="summary?.certificates || '—'"
          :icon="mdiCertificateOutline"
          tone="warning"
        />
        <AulaStat
          v-if="summary?.currentGrade"
          label="Nota actual"
          :value="formatScore(summary.currentGrade.equivalentScore)"
          :delta="`${summary.currentGrade.courseName} · ${summary.currentGrade.evaluatedWeight}% evaluado`"
          tone="info"
        />
      </div>

      <template v-if="overview?.items.length">
        <h2
          class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight mb-3"
        >
          Cursos en marcha
        </h2>
        <div class="grid grid-cols-1 gap-3.5 xl:grid-cols-2 mb-6">
          <CourseCard
            v-for="course in overview?.items"
            :key="course.id"
            :course="course"
            from="classroom.home"
          />
        </div>
      </template>

      <!-- Últimas notas: el otro motivo por el que se entra al aula -->
      <template v-if="summary?.latestGrades.length">
        <h2
          class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight mb-3"
        >
          Últimas notas registradas
        </h2>
        <AulaCard pad="sm">
          <div
            v-for="grade in summary?.latestGrades"
            :key="`${grade.courseName}-${grade.id}`"
            class="flex items-center justify-between gap-4 px-2 py-2.5 border-b border-line-soft last:border-0"
          >
            <div class="min-w-0">
              <p class="text-adm-base text-secondary-900 truncate">
                {{ grade.name }}
              </p>
              <p class="text-adm-sm text-secondary-500 truncate mt-0.5">
                {{ grade.courseName }} · {{ grade.typeName ?? "Evaluación" }}
              </p>
            </div>
            <span
              class="font-display text-adm-lg font-bold shrink-0"
              :class="grade.passed ? 'text-success-DEFAULT' : 'text-danger-DEFAULT'"
            >
              {{ formatScore(grade.score) }}
            </span>
          </div>
        </AulaCard>
      </template>

      <AulaEmpty
        v-if="!overview?.counts.all"
        title="Aún no tienes cursos"
        sub="Cuando se confirme tu matrícula, tus cursos y clases aparecerán acá."
      >
        <button
          type="button"
          class="inline-flex items-center gap-1.5 text-adm-base text-primary-500 cursor-pointer"
          @click="router.push({ name: 'classroom-courses' })"
        >
          Ver mis cursos
          <HeroCore :path="mdiArrowRight" class="size-3.5" />
        </button>
      </AulaEmpty>
    </template>
  </div>
</template>
