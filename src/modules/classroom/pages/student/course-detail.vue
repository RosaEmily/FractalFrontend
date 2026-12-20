<script setup lang="ts">
import { ErrorCode } from "@/shared/constants/error-code";
import { safeWebUrl } from "@/shared/utils/safe-url";
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { HeroCore } from "@/shared/components";
import { safeRequest } from "@/shared/utils/request";
import {
  mdiArrowLeft,
  mdiCalendarCheckOutline,
  mdiCertificateOutline,
  mdiChartBoxOutline,
  mdiVideoOutline,
} from "@mdi/js";
import studentService from "../../services/student.service";
import type { StudentCourse } from "../../models/classroom.model";
import {
  AulaEmpty,
  AulaLoadError,
  AulaPageHeader,
  AulaSkeleton,
  AulaPill,
  AulaStat,
} from "../../components/ui";
import CourseSessionsTab from "../../components/course-detail/course-sessions-tab.vue";
import CourseMaterialsTab from "../../components/course-detail/course-materials-tab.vue";
import CourseGradesTab from "../../components/course-detail/course-grades-tab.vue";
import CourseAttendanceTab from "../../components/course-detail/course-attendance-tab.vue";
import CourseClosingTab from "../../components/course-detail/course-closing-tab.vue";
import { formatPercent, formatScore, joinMeta } from "../../utils/format";
const props = defineProps<{ id: string }>();
const route = useRoute();
const router = useRouter();

const course = ref<StudentCourse | null>(null);
const loading = ref(true);
const failed = ref(false);
const tab = ref<"sessions" | "materials" | "grades" | "attendance" | "closing">(
  "sessions",
);

/**
 * Carga del contenido de la pestaña.
 *
 * El detalle llega en una sola respuesta, así que los datos ya están; el
 * esqueleto marca el cambio de vista para que el contenido no salte de golpe.
 * Es breve a propósito: alargarlo sería fingir una espera que no existe.
 */
const tabLoading = ref(false);

watch(tab, () => {
  tabLoading.value = true;
  setTimeout(() => (tabLoading.value = false), 180);
});

const tabs = computed(() => [
  { key: "sessions", label: `Clases (${course.value?.sessionsTotal ?? 0})` },
  {
    key: "materials",
    label: `Material (${course.value?.materials.length ?? 0})`,
  },
  { key: "grades", label: "Notas" },
  { key: "attendance", label: "Asistencia" },
  {
    key: "closing",
    label: course.value?.certificate ? "Certificado" : "Cierre del curso",
  },
]);

const goBack = () => {
  const from = route.query.from as string | undefined;
  const origins = ["classroom-home", "classroom-paths", "classroom-courses"];
  router.push({
    name: from && origins.includes(from) ? from : "classroom-courses",
  });
};

const goToSession = (sessionId: number) => {
  router.push({
    name: "classroom-session",
    params: { sessionId },
    query: { from: (route.query.from as string) ?? "classroom-courses" },
  });
};

const load = async () => {
  loading.value = true;
  failed.value = false;
  let result = await safeRequest(() => studentService.course(props.id));

  /*
   * La búsqueda del layout pide el detalle de cada curso al montar y `ApiRequest`
   * deduplica por endpoint: esa petición puede cancelar la de esta página, que
   * llega como `data: null` y se vería como "Curso no encontrado". Una petición
   * cancelada no es un curso inexistente: se reintenta una vez.
   */
  if (result.error?.code === ErrorCode.REQUEST_CANCELLED) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    result = await safeRequest(() => studentService.course(props.id));
  }

  course.value = result.data;
  failed.value = !!result.error;
  loading.value = false;
};

onMounted(load);
</script>

<template>
  <div>
    <button
      type="button"
      class="inline-flex items-center gap-1.5 text-adm-sm text-secondary-500 mb-4 cursor-pointer hover:text-secondary-900"
      @click="goBack"
    >
      <HeroCore :path="mdiArrowLeft" class="size-3.5" />
      Volver
    </button>

    <AulaSkeleton v-if="loading" kind="page" :rows="5" />

    <AulaLoadError
      v-else-if="failed"
      title="No pudimos cargar el curso"
      @retry="load"
    />

    <AulaEmpty
      v-else-if="!course"
      title="Curso no encontrado"
      sub="Puede que no esté en tu matrícula o que ya no exista."
    />

    <template v-else>
      <AulaPageHeader
        :eyebrow="joinMeta(course.offerName, course.offerPrefix)"
        :title="course.courseName"
        :sub="
          joinMeta(
            course.teacherName ?? 'Docente por asignar',
            course.scheduleText,
          )
        "
      >
        <template #actions>
          <a
            v-if="safeWebUrl(course.nextSession?.meetLink)"
            :href="safeWebUrl(course.nextSession?.meetLink) ?? undefined"
            target="_blank"
            rel="noopener noreferrer"
            class="v3-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-pill bg-primary-500 text-white text-adm-base font-semibold"
          >
            <HeroCore :path="mdiVideoOutline" class="size-4" />
            Entrar a la clase
          </a>
          <AulaPill v-else :tone="course.stateTone as never">
            {{ course.stateLabel }}
          </AulaPill>
        </template>
      </AulaPageHeader>

      <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4 mb-6">
        <AulaStat
          label="Clases dictadas"
          :value="`${course.sessionsDone}/${course.sessionsTotal}`"
          :delta="`${formatPercent(course.sessionsPercent)} del curso`"
        />
        <AulaStat
          label="Mi nota"
          :value="
            formatScore(course.finalGrade?.score ?? course.equivalentScore)
          "
          :delta="
            course.finalGrade
              ? 'Nota final'
              : `sobre el ${course.evaluatedWeight}% evaluado`
          "
          :icon="mdiChartBoxOutline"
          tone="info"
        />
        <AulaStat
          label="Mi asistencia"
          :value="formatPercent(course.attendancePercent)"
          :delta="`${course.attendanceLate} tardanzas · ${course.attendanceAbsent} faltas`"
          :icon="mdiCalendarCheckOutline"
          tone="success"
        />
        <AulaStat
          label="Certificado"
          :value="course.certificate ? 'Emitido' : '—'"
          :delta="course.certificate?.code ?? 'Al aprobar el curso'"
          :icon="mdiCertificateOutline"
          tone="warning"
        />
      </div>

      <div class="flex gap-1 mb-5 border-b border-line overflow-x-auto">
        <button
          v-for="item in tabs"
          :key="item.key"
          type="button"
          class="px-3.5 py-2 text-adm-base border-b-2 -mb-px whitespace-nowrap transition-colors cursor-pointer"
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

      <AulaSkeleton v-if="tabLoading" kind="table" :rows="5" />

      <CourseSessionsTab
        v-else-if="tab === 'sessions'"
        :course="course"
        @open="goToSession"
      />
      <CourseMaterialsTab v-else-if="tab === 'materials'" :course="course" />
      <CourseGradesTab v-else-if="tab === 'grades'" :course="course" />
      <CourseAttendanceTab v-else-if="tab === 'attendance'" :course="course" />
      <CourseClosingTab v-else :course="course" />
    </template>
  </div>
</template>
