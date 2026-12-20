<script setup lang="ts">
import { AulaCard, AulaEmpty, AulaNotice } from "../ui";
import { formatScore } from "../../utils/format";
import type { StudentCourse } from "../../models/classroom.model";

defineProps<{ course: StudentCourse }>();
</script>

<template>
  <AulaNotice v-if="!course.weightsOk" tone="warning" class="mb-4">
    Los pesos de las evaluaciones suman {{ course.weightTotal }}%, no 100%. El
    docente todavía está armando el cuadro de evaluación.
  </AulaNotice>

  <AulaCard v-if="course.evaluations.length" pad="sm">
    <div class="overflow-x-auto">
      <table class="w-full min-w-160 text-adm-base">
        <thead>
          <tr
            class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em]"
          >
            <th class="text-left px-2 py-2 font-medium">Evaluación</th>
            <th class="text-left px-2 py-2 font-medium">Tipo</th>
            <th class="text-left px-2 py-2 font-medium">Peso</th>
            <th class="text-left px-2 py-2 font-medium">Nota</th>
            <th class="text-left px-2 py-2 font-medium">Aporte</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="evaluation in course.evaluations"
            :key="evaluation.id"
            class="border-t border-line-soft"
          >
            <td class="px-2 py-2.5">
              <div class="text-secondary-900">{{ evaluation.name }}</div>
              <div
                v-if="evaluation.feedback"
                class="text-adm-sm text-secondary-500 italic mt-0.5"
              >
                «{{ evaluation.feedback }}»
              </div>
            </td>
            <td class="px-2 py-2.5 text-secondary-500">
              {{ evaluation.typeName ?? "—" }}
            </td>
            <td class="px-2 py-2.5 font-mono text-adm-sm">
              {{ evaluation.weight }}%
            </td>
            <td class="px-2 py-2.5">
              <span
                v-if="evaluation.score !== null"
                class="font-display font-bold"
                :class="
                  evaluation.passed
                    ? 'text-success-DEFAULT'
                    : 'text-danger-DEFAULT'
                "
              >
                {{ formatScore(evaluation.score) }}
              </span>
              <span v-else class="text-secondary-400">pendiente</span>
            </td>
            <td class="px-2 py-2.5 font-mono text-adm-sm text-secondary-500">
              {{ formatScore(evaluation.contribution) }}
            </td>
          </tr>
          <tr class="border-t border-line font-semibold">
            <td class="px-2 py-2.5 text-secondary-900" colspan="2">
              Acumulado sobre lo evaluado
            </td>
            <td class="px-2 py-2.5 font-mono text-adm-sm">
              {{ course.evaluatedWeight }}%
            </td>
            <td class="px-2 py-2.5 font-display text-secondary-900">
              {{ formatScore(course.equivalentScore) }}
            </td>
            <td class="px-2 py-2.5 font-mono text-adm-sm">
              {{ formatScore(course.accumulated) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="text-adm-sm text-secondary-400 mt-3 px-2">
      El aporte es nota × peso ÷ 100. Este curso aprueba con
      {{ formatScore(course.passingScore) }}.
    </p>
  </AulaCard>

  <AulaEmpty
    v-else
    title="El docente aún no publica el cuadro de evaluación"
    sub="El docente aún no ha definido el cuadro de evaluación del curso."
  />
</template>
