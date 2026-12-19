<script setup lang="ts">
import { HeroCore, InputNumberCore } from "@/shared/components";
import { mdiCheck, mdiPencilOutline } from "@mdi/js";
import ToggleCheck from "@/modules/admin/components/ui/toggle-check.vue";
import { AulaCard, AulaSpinner } from "../ui";
import { formatScore } from "../../utils/format";
import { useInjectedEvaluationsBoard } from "../../composables/useEvaluationsBoard";

const {
  editingScale,
  savingScore,
  savingRows,
  maxScore,
  customScore,
  useCustomScore,
  inheritedScore,
  saveScale,
  restoreCourseScore,
} = useInjectedEvaluationsBoard();
</script>

<template>
  <AulaCard pad="sm">
    <div class="flex items-center justify-between mb-4">
      <p
        class="font-mono text-adm-xs text-secondary-400 uppercase tracking-[0.06em]"
      >
        Escala y aprobación
      </p>

      <button
        v-if="editingScale"
        type="button"
        class="grid size-6.5 place-items-center rounded-pill bg-success-soft text-success-DEFAULT disabled:opacity-60"
        :class="
          savingScore || savingRows ? 'cursor-default' : 'cursor-pointer'
        "
        v-tooltip.top="'Guardar'"
        :disabled="savingScore || savingRows"
        @click="saveScale"
       aria-label="Guardar">
        <AulaSpinner v-if="savingScore || savingRows" :size="12" />
        <HeroCore v-else :path="mdiCheck" class="size-3.5" />
      </button>
      <button
        v-else
        type="button"
        class="cursor-pointer grid size-6.5 place-items-center rounded-pill text-secondary-400 hover:text-secondary-900"
        v-tooltip.top="'Editar'"
        @click="editingScale = true"
       aria-label="Editar">
        <HeroCore :path="mdiPencilOutline" class="size-3.5" />
      </button>
    </div>

    <div class="flex flex-wrap gap-7.5">
      <div>
        <p class="text-adm-sm text-secondary-500 mb-1.5">Nota máxima</p>
        <InputNumberCore
          v-if="editingScale"
          v-model="maxScore"
          class="aula-scale w-20"
          :min="1"
          :max="100"
          :max-fraction-digits="2"
          :show-buttons="false"
        />
        <p
          v-else
          class="font-display text-2xl font-extrabold text-secondary-900"
        >
          {{ formatScore(maxScore) }}
        </p>
      </div>

      <div>
        <p class="text-adm-sm text-secondary-500 mb-1.5">
          Mínima aprobatoria
        </p>
        <div class="inline-flex items-center gap-2">
          <InputNumberCore
            v-if="editingScale"
            v-model="customScore"
            class="aula-scale w-20"
            :min="0"
            :max="maxScore ?? 20"
            :max-fraction-digits="2"
            :show-buttons="false"
            :disabled="!useCustomScore"
          />
          <p
            v-else
            class="font-display text-2xl font-extrabold text-secondary-900"
          >
            {{ formatScore(customScore) }}
          </p>
          <span class="text-adm-sm text-secondary-400">
            / {{ formatScore(maxScore) }}
          </span>
        </div>
      </div>
    </div>

    <div
      class="mt-4.5 pt-4 border-t border-line-soft flex items-start justify-between gap-3"
    >
      <ToggleCheck
        :disabled="!editingScale"
        label="Este grupo usa su propia nota aprobatoria"
        :hint="
          useCustomScore
            ? 'Se guarda solo para este grupo (offer_courses)'
            : 'Se guarda en el curso y aplica a todos sus grupos'
        "
        :on="useCustomScore"
        @toggle="useCustomScore = $event"
      />

      <!--
        Atajo para volver a la nota del curso sin tener que desmarcar y
        recordar cuál era: el diseño lo ofrece solo cuando el grupo tiene
        nota propia, que es cuando hay algo que restaurar.
      -->
      <button
        v-if="editingScale && useCustomScore"
        type="button"
        class="cursor-pointer shrink-0 whitespace-nowrap text-adm-sm font-semibold text-primary-600"
        v-tooltip.top="'Restaurar la nota del curso'"
        @click="restoreCourseScore"
      >
        Restaurar a {{ formatScore(inheritedScore) }}
      </button>
    </div>

  </AulaCard>
</template>
