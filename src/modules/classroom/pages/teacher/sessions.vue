<script setup lang="ts">
import {
  AulaCourseSelect,
  AulaEmpty,
  AulaLoadError,
  AulaPageHeader,
  AulaSkeleton,
} from "../../components/ui";
import SessionMaterials from "../../components/session-materials.vue";
import AulaMeetLink from "../../components/aula-meet-link.vue";
import SessionList from "../../components/teacher-sessions/session-list.vue";
import SessionDetail from "../../components/teacher-sessions/session-detail.vue";
import SessionNotice from "../../components/teacher-sessions/session-notice.vue";
import AttendanceTable from "../../components/teacher-sessions/attendance-table.vue";
import BulkBar from "../../components/teacher-sessions/bulk-bar.vue";
import { useTeacherSessions } from "../../composables/useTeacherSessions";

const {
  courses,
  groups,
  sessions,
  summary,
  roster,
  selectedCourse,
  selectedSession,
  loading,
  loadingRoster,
  rosterFailed,
  loadRoster,
  loadingSessions,
  sessionsFailed,
  coursesFailed,
  reload,
  saving,
  marks,
  selected,
  allSelected,
  toggleAll,
  toggleOne,
  markOne,
  markSelected,
  currentSession,
  currentCourse,
  onMeetLinkSaved,
  sessionMeta,
  editable,
  markedCount,
  closeSession,
} = useTeacherSessions();
</script>

<template>
  <div>
    <AulaPageHeader
      eyebrow="CLASES EN VIVO"
      title="Sesiones de clase"
      sub="Cada clase cuelga de un horario del curso. Tú la marcas como dictada al cerrarla: eso registra la asistencia y ya no se puede editar."
    />

    <AulaSkeleton v-if="loading" kind="page" :rows="5" />

    <AulaLoadError
      v-else-if="coursesFailed"
      title="No pudimos cargar tus cursos"
      @retry="reload"
    />

    <AulaEmpty
      v-else-if="!courses.length"
      title="No hay clases por dictar"
      sub="Tus cursos todavía no tienen clases generadas. Las genera coordinación desde el horario del grupo."
    />

    <template v-else>
      <!--
        El diseño atenúa los cursos sin ficha cargada en vez de ocultarlos:
        que un curso no esté no dice nada, verlo en gris con el motivo sí.
      -->
      <AulaCourseSelect
        v-model="selectedCourse"
        :groups="groups"
        :filter="(c) => c.has_sessions"
        disabled-hint="Aún sin datos cargados"
      />

      <AulaSkeleton v-if="loadingSessions" kind="page" :rows="5" />

      <AulaLoadError
        v-else-if="sessionsFailed"
        title="No pudimos cargar las clases"
        @retry="reload"
      />

      <div v-else class="grid grid-cols-1 gap-3.5 xl:grid-cols-[20rem_minmax(0,1fr)]">
        <SessionList
          :sessions="sessions"
          :summary="summary"
          :selected-session="selectedSession"
          @select="selectedSession = $event"
        />

        <!--
          Detalle y lista de asistencia.

          ⚠️ `min-w-0`: una columna `1fr` de grid tiene `min-width: auto`, así
          que el `min-w` de la tabla de asistencia la ensancha y desborda la
          PÁGINA entera en vez de hacer scroll solo la tabla.
        -->
        <div class="flex min-w-0 flex-col gap-4">
          <AulaMeetLink
            v-if="currentCourse"
            :key="currentCourse.id"
            :course="currentCourse"
            :session="currentSession"
            @saved="onMeetLinkSaved"
          />

          <SessionDetail
            v-if="currentSession"
            :session="currentSession"
            :session-meta="sessionMeta"
            :editable="editable"
          />

          <SessionNotice
            :roster="roster"
            :editable="editable"
            :marked-count="markedCount"
            :saving="saving"
            @close="closeSession"
          />

          <AttendanceTable
            :roster="roster"
            :loading-roster="loadingRoster"
            :roster-failed="rosterFailed"
            :editable="editable"
            :all-selected="allSelected"
            :selected="selected"
            :marks="marks"
            :saving="saving"
            @toggle-all="toggleAll"
            @toggle-one="toggleOne"
            @mark="markOne"
            @retry="currentSession && loadRoster(currentSession.id)"
          />

          <BulkBar
            v-if="editable && selected.length"
            :count="selected.length"
            :saving="saving"
            @mark="markSelected"
            @cancel="selected = []"
          />

          <!--
            Sin botón de guardar: marcar ES guardar. La nota explica la única
            regla que no se ve en la tabla.
          -->
          <p
            v-if="editable"
            class="mt-3 border-t border-line-soft px-2 pt-3 text-adm-sm text-secondary-400"
          >
            La columna «Entrada» es la hora a la que el alumno se conectó. Hay
            una sola marca por alumno y clase: volver a pasar lista corrige, no
            duplica.
          </p>

          <!-- Material de la clase: subir, programar y eliminar -->
          <SessionMaterials
            v-if="currentSession"
            :key="currentSession.id"
            :class-session-id="currentSession.id"
            :session-date="
              currentSession.lima_date ?? currentSession.session_date
            "
            class="mt-3.5"
          />
        </div>
      </div>
    </template>
  </div>
</template>
