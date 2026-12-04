<script setup lang="ts">
import { HeroCore } from "@/shared/components";
import { mdiCheck } from "@mdi/js";
import { AulaCard, AulaPill } from "../ui";
import { useInjectedEvaluationsBoard } from "../../composables/useEvaluationsBoard";

/**
 * Las 4 reglas que el diseño muestra junto al cuadro. Son las que el docente
 * necesita saber ANTES de guardar, no documentación: explican por qué una fila
 * calificada se bloquea y por qué la suma tiene que dar 100.
 */
const EVALUATION_RULES = [
  "Los pesos deben sumar exactamente 100% para cerrar el acta.",
  "Una evaluación ya calificada no se elimina ni cambia de peso: alteraría notas emitidas.",
  "El alumno ve el cuadro completo, con pesos, antes de rendir.",
  "La nota final es la suma de nota × peso ÷ 100, comparada contra la mínima aprobatoria.",
];

const { rows, draftOk } = useInjectedEvaluationsBoard();
</script>

<template>
  <AulaCard pad="sm">
    <p
      class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em] mb-4"
    >
      Reglas del cuadro
    </p>

    <div class="flex flex-col gap-3.5">
      <div
        v-for="rule in EVALUATION_RULES"
        :key="rule"
        class="flex items-start gap-2.5"
      >
        <span
          class="grid size-4.5 shrink-0 place-items-center rounded-pill bg-success-soft mt-px"
        >
          <HeroCore
            :path="mdiCheck"
            class="size-2.5 text-success-DEFAULT"
          />
        </span>
        <span class="text-adm-base text-secondary-500 leading-relaxed">
          {{ rule }}
        </span>
      </div>
    </div>

    <div v-if="rows.length && draftOk" class="mt-4.5">
      <AulaPill tone="success" size="sm">
        Publicado para los alumnos
      </AulaPill>
    </div>
  </AulaCard>
</template>
