<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import {
  mdiAccountGroupOutline,
  mdiBookOpenPageVariantOutline,
  mdiCalendarBlankOutline,
  mdiChartBoxOutline,
} from "@mdi/js";
import { useClassroomRole } from "../../composables/useClassroomRole";
import { useTeacherHome } from "../../composables/useTeacherHome";
import {
  AulaCard,
  AulaEmpty,
  AulaLoadError,
  AulaPageHeader,
  AulaSkeleton,
  AulaStat,
} from "../../components/ui";
import NextClassCard from "../../components/teacher-home/next-class-card.vue";
import PendingList from "../../components/teacher-home/pending-list.vue";
import UpcomingTable from "../../components/teacher-home/upcoming-table.vue";
import { formatDate, weekdayLabel } from "../../utils/format";

const { user } = useClassroomRole();
const {
  courses,
  loading,
  loadFailed,
  load,
  today,
  activeCourses,
  students,
  groupCount,
  upcoming,
  nextSession,
  nextLabel,
  pending,
  weekCount,
  weekDaysLabel,
  attendancePercent,
  goToNext,
} = useTeacherHome();
</script>

<template>
  <div>
    <AulaPageHeader
      :eyebrow="`${weekdayLabel(today)} ${formatDate(today, true)}`"
      :title="`Hola, ${user?.first_name ?? ''}`"
      :sub="
        loading || loadFailed
          ? ''
          : `${activeCourses} cursos activos en ${groupCount} grupos · ${students} alumnos a tu cargo.`
      "
    />

    <AulaSkeleton v-if="loading" kind="page" :rows="4" />

    <AulaLoadError
      v-else-if="loadFailed"
      title="No pudimos cargar tu panel"
      @retry="load"
    />

    <template v-else>
      <!--
        Próxima clase + pendientes, lado a lado (`1.35fr 1fr` del diseño).
        Estaban uno debajo del otro y la mitad derecha quedaba desperdiciada.
      -->
      <div class="grid grid-cols-1 gap-5 mb-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <NextClassCard
          v-if="nextSession"
          :session="nextSession"
          :label="nextLabel"
          @go="goToNext"
        />

        <!-- Sin próxima clase el hueco se explica, no se deja vacío. -->
        <AulaCard v-else class="flex items-center">
          <p class="text-adm-base text-secondary-400">
            No tienes clases programadas por delante. Las siguientes aparecerán
            acá en cuanto coordinación las genere desde el horario.
          </p>
        </AulaCard>

        <PendingList v-if="pending.length" :items="pending" />
      </div>

      <div
        class="mb-7 grid gap-4"
        style="grid-template-columns: repeat(auto-fit, minmax(13.125rem, 1fr))"
      >
        <AulaStat
          label="Cursos asignados"
          :value="courses.length || '—'"
          :delta="`${groupCount} ${groupCount === 1 ? 'grupo' : 'grupos'}`"
          :icon="mdiBookOpenPageVariantOutline"
        />
        <AulaStat
          label="Alumnos a cargo"
          :value="students || '—'"
          :icon="mdiAccountGroupOutline"
          tone="info"
        />
        <AulaStat
          label="Clases esta semana"
          :value="weekCount || '—'"
          :delta="weekDaysLabel"
          :icon="mdiCalendarBlankOutline"
          tone="success"
        />
        <AulaStat
          label="Asistencia promedio"
          :value="attendancePercent"
          delta="de mis cursos"
          :icon="mdiChartBoxOutline"
          tone="warning"
        />
      </div>

      <!-- Próximas clases -->
      <template v-if="upcoming.length">
        <UpcomingTable :sessions="upcoming" />
      </template>

      <AulaEmpty
        v-else-if="!courses.length"
        title="Aún no tienes cursos asignados"
        sub="Cuando coordinación te asigne un curso de un grupo, sus clases y alumnos aparecerán acá."
      >
        <HeroCore :path="mdiCalendarBlankOutline" class="size-4" />
      </AulaEmpty>
    </template>
  </div>
</template>
