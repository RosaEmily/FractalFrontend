<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiPlus } from "@mdi/js";
import type {
  TeacherSessionDTO,
  TeacherSessionsSummaryDTO,
} from "../../dto/teacher.dto";
import { AulaCard, AulaPill } from "../ui";
import { formatDate } from "../../utils/format";
import { sessionListState } from "../../utils/teacher-labels";

defineProps<{
  sessions: TeacherSessionDTO[];
  /** Totales de la lista, calculados por la API. */
  summary: TeacherSessionsSummaryDTO | null;
  selectedSession: number | null;
}>();

defineEmits<{ select: [id: number] }>();
</script>

<template>
  <!-- Lista de clases del curso -->
  <!--
    `self-start`: el diseño lo marca explícito (`alignSelf: 'flex-start'`,
    jsx:213). Sin eso la tarjeta se estira al alto de la columna de la
    derecha y un curso de 3 clases deja media pantalla en blanco.
  -->
  <AulaCard pad="none" class="max-h-160 self-start overflow-y-auto">
    <!--
      Cabecera de la lista con su fondo, como el diseño (`AulaRow header`,
      jsx:215). Era un párrafo suelto sin fondo ni el botón de la derecha.

      ⚠️ Va con `pad="none"`, no con `pad="sm"` + márgenes negativos: sin
      el `overflow-hidden` que trae `none`, la franja se sale por el radio
      de la tarjeta y le corta la esquina.
    -->
    <div class="flex items-center gap-2 bg-surface-page px-4 py-2.5">
      <span
        class="flex-1 font-mono text-adm-xs uppercase tracking-[0.06em] text-secondary-400"
      >
        {{ summary?.total ?? 0 }} clases · {{ summary?.done ?? 0 }} dictadas
      </span>
      <!--
        ⚠️ El "+" del diseño abre el alta manual de una sesión fuera del
        horario regular, y NO hay endpoint para eso: el docente no puede
        crear sesiones y una clase suelta necesita un `schedule_id` que el
        diseño no dice de dónde sale. Se deja el hueco visible con el
        motivo en vez de un botón que no haría nada.
      -->
      <span
        class="cursor-not-allowed text-secondary-300"
        v-tooltip.top="
          'El alta manual de sesiones todavía no está disponible: las genera coordinación académica desde el horario.'
        "
      >
        <HeroCore :path="mdiPlus" class="size-4" />
      </span>
    </div>
    <!--
      La fila activa va SIN radio: en el diseño (`AulaRow`, shell.jsx:350)
      es una franja a ancho completo de la tabla, no una píldora.
    -->
    <button
      v-for="session in sessions"
      :key="session.id"
      type="button"
      class="adm-row w-full grid grid-cols-[3.375rem_minmax(0,1fr)_5.75rem] items-center gap-2 px-4 py-2.5 border-t border-line-soft text-left cursor-pointer"
      :class="session.id === selectedSession ? 'bg-accent-soft' : ''"
      @click="$emit('select', session.id)"
    >
      <!--
        Fecha y TEMA, no el nombre: en una lista de 9 clases lo que
        distingue una de otra es de qué trata, no que sea la "Sesión 5".
      -->
      <span
        class="font-mono text-adm-sm"
        :class="
          session.id === selectedSession
            ? 'text-primary-600'
            : 'text-secondary-400'
        "
      >
        {{ formatDate(session.session_date) }}
      </span>
      <span
        class="text-adm-base truncate"
        :class="
          session.id === selectedSession
            ? 'text-primary-600 font-bold'
            : 'text-secondary-900'
        "
      >
        {{ session.topic ?? session.name ?? "Sin tema" }}
      </span>
      <!--
        "Hoy" gana a "Pendiente": el diseño lo trata como estado propio
        porque es la única clase sobre la que hay que actuar hoy mismo.
        Una clase ya marcada conserva su estado real.
      -->
      <AulaPill :tone="sessionListState(session).tone" size="sm">
        {{ sessionListState(session).label }}
      </AulaPill>
    </button>
  </AulaCard>
</template>
