<script setup lang="ts">
import {
  AulaEmpty,
  AulaLoadError,
  AulaPageHeader,
  AulaSkeleton,
} from "../../components/ui";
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
  weekStart,
  weekDays,
  hours,
  byDay,
  blockStyle,
  upcoming,
  shiftWeek,
  goToday,
  monthCells,
  shiftMonth,
  rangeLabel,
  openSession,
} = useStudentAgenda();
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="CLASES EN VIVO"
      title="Cronograma"
      sub="Cada clase cuelga de un horario del curso. Los colores distinguen tus cursos; las clases dictadas quedan atenuadas."
    >
      <template #actions>
        <div class="flex gap-1">
          <button
            v-for="item in [
              { key: 'week', label: 'Semana' },
              { key: 'month', label: 'Mes' },
              { key: 'list', label: 'Lista' },
            ]"
            :key="item.key"
            type="button"
            class="px-3 py-1.5 rounded-adm-sm text-adm-sm cursor-pointer"
            :class="
              view === item.key
                ? 'bg-accent-soft text-primary-500 font-semibold'
                : 'text-secondary-500'
            "
            @click="view = item.key as never"
          >
            {{ item.label }}
          </button>
        </div>
      </template>
    </AulaPageHeader>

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
      :week-start="weekStart"
      :today="today"
      :week-days="weekDays"
      :hours="hours"
      :by-day="byDay"
      :block-style="blockStyle"
      @shift="shiftWeek"
      @today="goToday"
      @open="openSession"
    />

    <AgendaMonth
      v-else-if="view === 'month'"
      :range-label="rangeLabel"
      :month-cells="monthCells"
      @shift="shiftMonth"
      @open="openSession"
    />

    <AgendaList
      v-else
      :upcoming="upcoming"
      :today="today"
      @open="openSession"
    />
  </div>
</template>
