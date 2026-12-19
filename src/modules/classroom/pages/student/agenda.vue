<script setup lang="ts">
import {
  AulaEmpty,
  AulaLoadError,
  AulaPageHeader,
  AulaSkeleton,
} from "../../components/ui";
import AgendaCourseFilter from "../../components/agenda/agenda-course-filter.vue";
import AgendaToolbar from "../../components/agenda/agenda-toolbar.vue";
import AgendaList from "../../components/agenda/agenda-list.vue";
import AgendaMonth from "../../components/agenda/agenda-month.vue";
import AgendaWeek from "../../components/agenda/agenda-week.vue";
import { useStudentAgenda } from "../../composables/useStudentAgenda";

const {
  sessions,
  loading,
  failed,
  load,
  view,
  today,
  weekDays,
  hours,
  hourFrom,
  positioned,
  blockStyle,
  upcoming,
  shift,
  goToday,
  monthCells,
  rangeLabel,
  openSession,
  openDay,
  courses,
  toggleCourse,
  showAllCourses,
} = useStudentAgenda();
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="CLASES EN VIVO"
      title="Cronograma"
      sub="Cada clase cuelga de un horario del curso. Los colores distinguen tus cursos; las clases dictadas quedan atenuadas."
    />

    <AgendaToolbar
      v-if="!loading && !failed && sessions.length"
      v-model:view="view"
      :title="rangeLabel"
      @shift="shift"
      @today="goToday"
    />

    <AgendaCourseFilter
      v-if="!loading && !failed && courses.length > 1"
      :courses="courses"
      @toggle="toggleCourse"
      @reset="showAllCourses"
    />

    <AulaSkeleton v-if="loading" kind="panel" />

    <AulaLoadError
      v-else-if="failed"
      title="No pudimos cargar tu cronograma"
      @retry="load"
    />

    <template v-else-if="!sessions.length">
      <AulaEmpty
        title="Todavía no tienes clases"
        sub="Cuando coordinación genere las clases de tus cursos, las verás acá con su horario."
      />
    </template>

    <AgendaWeek
      v-else-if="view === 'week'"
      :today="today"
      :week-days="weekDays"
      :hours="hours"
      :hour-from="hourFrom"
      :positioned="positioned"
      :block-style="blockStyle"
      @open="openSession"
    />

    <AgendaMonth
      v-else-if="view === 'month'"
      :month-cells="monthCells"
      @open="openSession"
      @open-day="openDay"
    />

    <AgendaList
      v-else
      :upcoming="upcoming"
      :today="today"
      @open="openSession"
    />
  </div>
</template>
