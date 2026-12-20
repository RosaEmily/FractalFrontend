<script setup lang="ts">
import type { FinalsStudentDTO } from "../../dto/teacher.dto";
import { AulaAvatar, AulaCard, AulaPill } from "../ui";
import { formatPercent, formatScore } from "../../utils/format";

defineProps<{
  students: FinalsStudentDTO[];
}>();
</script>

<template>
  <!--
    GRID, no `<table>`: el diseño (jsx:827) fija cinco anchos y deja UNA
    columna `minmax(11.875rem,1fr)` para que Alumno absorba el sobrante. Una
    tabla hace lo contrario —reparte el ancho libre entre las columnas sin
    ancho— así que las de dato se estiraban a lo largo de toda la pantalla
    y el nombre quedaba apretado contra el borde.
  -->
  <AulaCard pad="none">
    <div class="overflow-x-auto">
      <div class="min-w-200">
        <div
          class="grid grid-cols-[minmax(11.875rem,1fr)_6.5625rem_6.5625rem_7.8125rem_7.8125rem_6.875rem] items-center gap-3.5 bg-surface-page px-4.5 py-2.5 font-mono text-adm-label uppercase tracking-[0.05em] text-secondary-400"
        >
          <span>Alumno</span>
          <span>Acumulado</span>
          <span>Nota final</span>
          <span>Resultado</span>
          <span>Certificado</span>
          <span>Asistencia</span>
        </div>

        <div
          v-for="(student, index) in students"
          :key="student.enrollment_course_id"
          class="grid grid-cols-[minmax(11.875rem,1fr)_6.5625rem_6.5625rem_7.8125rem_7.8125rem_6.875rem] items-center gap-3.5 border-t border-line-soft px-4.5 py-3.25"
        >
          <div class="flex min-w-0 items-center gap-2.75">
            <AulaAvatar :name="student.full_name" :index="index" />
            <div class="min-w-0">
              <div
                class="truncate text-adm-md font-semibold text-secondary-900"
              >
                {{ student.full_name }}
              </div>
              <div class="font-mono text-adm-xs text-secondary-400">
                DNI {{ student.document_masked }}
              </div>
            </div>
          </div>

          <!--
            Acumulado: la ponderada ANTES del cierre. Es contra lo que
            se contrasta la nota final, así que va a su izquierda.
          -->
          <span
            v-if="student.accumulated !== null"
            class="font-mono text-adm-base text-secondary-500"
          >
            {{ formatScore(Number(student.accumulated)) }}
          </span>
          <span v-else class="text-secondary-300">—</span>

          <span
            v-if="student.final_score !== null"
            class="font-display text-adm-lg font-extrabold"
            :class="
              student.approved ? 'text-success-DEFAULT' : 'text-danger-DEFAULT'
            "
          >
            {{ formatScore(Number(student.final_score)) }}
          </span>
          <span v-else class="font-display text-adm-lg text-secondary-400">
            —
          </span>

          <div>
            <AulaPill
              v-if="student.approved !== null"
              :tone="student.approved ? 'success' : 'danger'"
              size="sm"
            >
              {{ student.approved ? "Aprobado" : "Desaprobado" }}
            </AulaPill>
            <AulaPill v-else tone="warning" size="sm"> Sin calcular </AulaPill>
          </div>

          <!--
            Los tres estados del diseño: sin nota final el certificado
            ni siquiera se puede pedir ("bloqueado"), y un desaprobado
            nunca lo recibe ("no aplica"). Un "—" para ambos casos
            parecía un dato que falta.
          -->
          <div>
            <span
              v-if="student.final_score === null"
              class="text-adm-sm text-secondary-400"
            >
              bloqueado
            </span>
            <AulaPill
              v-else-if="student.approved && student.certificate_code"
              tone="success"
              size="sm"
            >
              Emitido
            </AulaPill>
            <AulaPill v-else-if="student.approved" tone="warning" size="sm">
              En trámite
            </AulaPill>
            <span v-else class="text-adm-sm text-secondary-400">
              no aplica
            </span>
          </div>

          <span
            v-if="student.attendance_percent !== null"
            class="font-mono text-adm-sm text-secondary-500"
          >
            {{ formatPercent(student.attendance_percent) }}
          </span>
          <span v-else class="text-secondary-300">—</span>
        </div>
      </div>
    </div>
  </AulaCard>
</template>
