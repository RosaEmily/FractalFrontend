<script setup lang="ts">
import { AulaCard, AulaEmpty, AulaNotice, AulaPill } from "../ui";
import { formatDate, formatScore, localDay } from "../../utils/format";
import type { StudentCourse } from "../../models/classroom.model";

defineProps<{ course: StudentCourse }>();
</script>

<template>
  <AulaCard v-if="course.finalGrade" class="mb-4">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <span
          class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em]"
        >
          Nota final
        </span>
        <p
          class="font-display text-5xl font-extrabold text-secondary-900 tracking-tight leading-none mt-2"
        >
          {{ formatScore(course.finalGrade.score) }}
          <span class="text-adm-lg text-secondary-400 font-bold">/ 20</span>
        </p>
      </div>
      <AulaPill :tone="course.finalGrade.approved ? 'success' : 'danger'">
        {{ course.finalGrade.approved ? "Aprobado" : "Desaprobado" }}
      </AulaPill>
    </div>
    <p class="text-adm-sm text-secondary-500 mt-3">
      Acta cerrada el
      {{ formatDate(localDay(course.finalGrade.calculatedAt), true) }}. Este curso aprueba
      con {{ formatScore(course.passingScore) }}.
    </p>
  </AulaCard>

  <AulaCard v-if="course.certificate">
    <span
      class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em]"
    >
      Certificado
    </span>
    <p
      class="font-display text-adm-lg font-bold text-secondary-900 tracking-tight mt-2"
    >
      {{ course.certificate.templateName ?? "Certificado del curso" }}
    </p>
    <p class="font-mono text-adm-base text-secondary-900 mt-2">
      {{ course.certificate.code }}
    </p>
    <p class="text-adm-sm text-secondary-500 mt-1">
      Emitido el {{ formatDate(course.certificate.issuedDate, true) }}
    </p>
  </AulaCard>

  <AulaNotice v-else-if="course.finalGrade?.approved" tone="info" class="mt-4">
    Aprobaste el curso. Tu certificado está en cola de emisión.
  </AulaNotice>

  <AulaEmpty
    v-else-if="!course.finalGrade"
    title="El curso sigue abierto"
    :sub="`Llevas ${course.evaluatedWeight}% del peso evaluado y ${formatScore(course.accumulated)} puntos acumulados de 20. La nota final se calcula cuando el docente cierra el acta.`"
  />
</template>
